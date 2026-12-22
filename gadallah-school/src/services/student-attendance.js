'use strict';

// Student attendance: what the teacher saw in the room. One row per student per
// session. The teacher records the class, a floor supervisor fixes exceptions
// (a late arrival, a mistake) in the classes assigned to them, and the office
// can change anything. The teacher's own check-in is a separate record and is
// untouched by this file.

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');

const STATUSES = ['present', 'late', 'absent', 'excused'];

const findSession = db.prepare(`
  SELECT s.id, s.teacher_id, s.class_id, s.session_date, s.opens_at, s.closes_at, s.label,
         c.name AS class_name
  FROM attendance_sessions s
  LEFT JOIN classes c ON c.id = s.class_id
  WHERE s.id = ?
`);

const findEnrolment = db.prepare('SELECT 1 FROM enrollments WHERE class_id = ? AND student_id = ?');
const countEnrolled = db.prepare('SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ?');

const rosterRows = db.prepare(`
  SELECT st.id AS student_id, u.full_name, st.student_code,
         sa.status, sa.minutes_late, sa.note, sa.recorded_at,
         ru.full_name AS recorded_by
  FROM enrollments e
  JOIN students st ON st.id = e.student_id
  JOIN users u ON u.id = st.user_id
  LEFT JOIN student_attendance sa ON sa.session_id = ? AND sa.student_id = st.id
  LEFT JOIN users ru ON ru.id = sa.recorded_by
  WHERE e.class_id = ?
  ORDER BY u.full_name
`);

const upsert = db.prepare(`
  INSERT INTO student_attendance (session_id, student_id, status, minutes_late, note, recorded_by, recorded_at)
  VALUES (?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ON CONFLICT (session_id, student_id) DO UPDATE SET
    status = excluded.status,
    minutes_late = excluded.minutes_late,
    note = excluded.note,
    recorded_by = excluded.recorded_by,
    recorded_at = excluded.recorded_at
`);

function getSession(id) {
  const row = findSession.get(id);
  if (!row) throw HttpError.notFound('مفيش حصة حضور بالرقم ده');
  return row;
}

function followsClass(actor, classId) {
  if (!classId) return false;
  return Boolean(
    db.prepare('SELECT 1 FROM supervisor_assignments WHERE user_id = ? AND class_id = ?').get(actor.userId, classId)
  );
}

// The session's own teacher, a floor supervisor of that class, and the office
// may look at the roster.
function assertCanRead(actor, session) {
  if (actor.scope === 'all') return;
  if (actor.teacherId && actor.teacherId === session.teacher_id) return;
  if (actor.scope === 'assigned' && followsClass(actor, session.class_id)) return;
  throw HttpError.forbidden('مش من حقك تشوف حضور الطلاب في الحصة دي');
}

// Recording is wider than looking: the teacher records their session, a floor
// supervisor corrects the classes assigned to them, the office fixes anything.
function assertCanMark(actor, session) {
  if (actor.scope === 'all' && actor.can('attendance.record')) return;
  if (actor.teacherId && actor.teacherId === session.teacher_id) return;
  if (actor.scope === 'assigned' && followsClass(actor, session.class_id)) return;
  throw HttpError.forbidden('مش من حقك تسجل حضور الطلاب في الحصة دي');
}

function roster(actor, sessionId) {
  const session = getSession(sessionId);
  assertCanRead(actor, session);
  if (!session.class_id) {
    return { session, class_name: null, class_size: 0, recorded: 0, students: [] };
  }
  const students = rosterRows.all(sessionId, session.class_id);
  return {
    session,
    class_name: session.class_name,
    class_size: countEnrolled.get(session.class_id).n,
    recorded: students.filter((student) => student.status).length,
    students
  };
}

function readStatus(entry) {
  const status = validate.oneOf(entry.status, STATUSES, 'status');
  const minutesLate =
    entry.minutes_late === undefined || entry.minutes_late === null
      ? status === 'late'
        ? 0
        : 0
      : validate.integer(entry.minutes_late, 'minutes_late', { min: 0, max: 600 });
  const note = validate.text(entry.note, 'note', { max: 200, optional: true });
  return { status, minutesLate, note };
}

function markMany(actor, sessionId, payload) {
  const session = getSession(sessionId);
  assertCanMark(actor, session);
  if (!session.class_id) {
    throw HttpError.badRequest('الحصة دي مش مربوطة بفصل، فمفيش طلاب تسجل حضورهم');
  }
  const records = Array.isArray(payload.records) ? payload.records : null;
  if (!records || records.length === 0) {
    throw HttpError.badRequest('ابعت حضور طالب واحد على الأقل');
  }

  const write = db.transaction(() => {
    for (const entry of records) {
      const studentId = validate.id(entry.student_id, 'student_id');
      if (!findEnrolment.get(session.class_id, studentId)) {
        throw HttpError.badRequest('الطالب ده مش في فصل الحصة');
      }
      const { status, minutesLate, note } = readStatus(entry);
      // An absence is a decision about a child's record, so it belongs to the
      // office; a teacher or a supervisor records who is in the room.
      if ((status === 'absent' || status === 'excused') && actor.scope !== 'all') {
        throw HttpError.forbidden('تسجيل الغياب متاح لإدارة المدرسة بس');
      }
      upsert.run(sessionId, studentId, status, minutesLate, note || null, actor.userId);
    }
  });
  write();

  audit.record(actor.userId, 'attendance.students_mark', 'attendance_sessions', sessionId, {
    records: records.length
  });
  return roster(actor, sessionId);
}

function markOne(actor, sessionId, studentId, payload) {
  return markMany(actor, sessionId, { records: [{ ...payload, student_id: studentId }] });
}

// A student reads their own record; a parent reads their child's; staff read
// inside their scope.
function assertCanReadStudent(actor, studentId) {
  if (actor.studentId && actor.studentId === studentId) return;
  if (actor.parentId) {
    const child = db
      .prepare('SELECT 1 FROM parent_students WHERE parent_id = ? AND student_id = ?')
      .get(actor.parentId, studentId);
    if (child) return;
  }
  if (actor.scope === 'all') return;
  if (actor.teacherId) {
    const taught = db
      .prepare(
        `SELECT 1 FROM enrollments e JOIN class_subjects cs ON cs.class_id = e.class_id
         WHERE e.student_id = ? AND cs.teacher_id = ?`
      )
      .get(studentId, actor.teacherId);
    if (taught) return;
  }
  if (actor.scope === 'assigned') {
    const followed = db
      .prepare(
        `SELECT 1 FROM enrollments e JOIN supervisor_assignments sa ON sa.class_id = e.class_id
         WHERE e.student_id = ? AND sa.user_id = ?`
      )
      .get(studentId, actor.userId);
    if (followed) return;
  }
  throw HttpError.forbidden('مش من حقك تشوف حضور الطالب ده');
}

function forStudent(actor, studentId, query) {
  const id = validate.id(studentId, 'student_id');
  assertCanReadStudent(actor, id);
  const clauses = ['sa.student_id = ?'];
  const params = [id];
  if (query && query.from) {
    clauses.push('s.session_date >= ?');
    params.push(validate.dateOnly(query.from, 'from'));
  }
  if (query && query.to) {
    clauses.push('s.session_date <= ?');
    params.push(validate.dateOnly(query.to, 'to'));
  }
  const rows = db
    .prepare(
      `SELECT sa.session_id, sa.status, sa.minutes_late, sa.note, sa.recorded_at,
              s.session_date, s.opens_at, s.closes_at, s.label, c.name AS class_name
       FROM student_attendance sa
       JOIN attendance_sessions s ON s.id = sa.session_id
       LEFT JOIN classes c ON c.id = s.class_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY s.opens_at DESC`
    )
    .all(...params);
  return rows;
}

module.exports = { roster, markMany, markOne, forStudent, STATUSES };
