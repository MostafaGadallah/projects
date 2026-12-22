'use strict';

const db = require('../db/connection');
const config = require('../config');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const settings = require('./settings');
const { haversineMeters } = require('../utils/geo');
const audit = require('../utils/audit');

const sessionSelect = `
  SELECT s.id, s.teacher_id, u.full_name AS teacher, t.employee_code, s.session_date,
         s.opens_at, s.closes_at, s.label, s.class_id, c.name AS class_name,
         (SELECT COUNT(*) FROM student_attendance sa WHERE sa.session_id = s.id) AS students_recorded,
         (SELECT COUNT(*) FROM enrollments en WHERE en.class_id = s.class_id) AS class_size,
         ta.id AS attendance_id, ta.check_in_at, ta.check_out_at, ta.status,
         ta.minutes_late, ta.check_in_distance_m, ta.check_out_distance_m
  FROM attendance_sessions s
  JOIN teachers t ON t.id = s.teacher_id
  JOIN users u ON u.id = t.user_id
  LEFT JOIN classes c ON c.id = s.class_id
  LEFT JOIN teacher_attendance ta ON ta.session_id = s.id
`;

// The classes a floor supervisor follows, as a subquery so one clause covers
// both "whose session is this" and "which students are in it".
const assignedSessionsClause = `s.teacher_id IN (
  SELECT cs.teacher_id FROM class_subjects cs
  JOIN supervisor_assignments sa ON sa.class_id = cs.class_id
  WHERE sa.user_id = ? AND cs.teacher_id IS NOT NULL)`;

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function listSessions(actor, query) {
  const clauses = [];
  const params = [];

  if (actor.scope === 'all') {
    if (query.teacher_id) {
      clauses.push('s.teacher_id = ?');
      params.push(validate.id(query.teacher_id, 'teacher_id'));
    }
  } else if (actor.scope === 'assigned') {
    clauses.push(assignedSessionsClause);
    params.push(actor.userId);
  } else if (actor.teacherId) {
    clauses.push('s.teacher_id = ?');
    params.push(actor.teacherId);
  } else {
    throw HttpError.forbidden('الحضور متاح للمدرسين وللأدوار اللي بتتابع المدرسة أو الفصول المسندة لها');
  }

  if (query.date) {
    clauses.push('s.session_date = ?');
    params.push(validate.dateOnly(query.date, 'date'));
  }
  if (query.from) {
    clauses.push('s.session_date >= ?');
    params.push(validate.dateOnly(query.from, 'from'));
  }
  if (query.to) {
    clauses.push('s.session_date <= ?');
    params.push(validate.dateOnly(query.to, 'to'));
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`${sessionSelect} ${where} ORDER BY s.session_date DESC, s.opens_at DESC`).all(...params);
}

function getSessionRow(id) {
  const row = db.prepare(`${sessionSelect} WHERE s.id = ?`).get(id);
  if (!row) throw HttpError.notFound('مفيش حصة حضور بالرقم ده');
  return row;
}

function getSession(actor, id) {
  const row = getSessionRow(id);
  const isOwner = Boolean(actor.teacherId) && actor.teacherId === row.teacher_id;
  if (actor.scope === 'assigned') {
    const allowed = db.prepare(`SELECT 1 FROM attendance_sessions s WHERE s.id = ? AND ${assignedSessionsClause}`).get(id, actor.userId);
    if (!allowed) throw HttpError.forbidden('الحصة دي مش ضمن الفصول المسندة لك');
    return row;
  }
  if (actor.scope !== 'all' && !isOwner) {
    throw HttpError.forbidden('تقدر تشوف حصصك انت بس');
  }
  return row;
}

function createSession(actor, payload) {
  validate.requireFields(payload, ['teacher_id', 'session_date', 'opens_at', 'closes_at']);
  const teacherId = validate.id(payload.teacher_id, 'teacher_id');
  if (!db.prepare('SELECT 1 FROM teachers WHERE id = ?').get(teacherId)) {
    throw HttpError.badRequest('المدرس ده مش موجود');
  }
  const sessionDate = validate.dateOnly(payload.session_date, 'session_date');
  const opensAt = validate.dateTime(payload.opens_at, 'opens_at');
  const closesAt = validate.dateTime(payload.closes_at, 'closes_at');
  if (new Date(closesAt) <= new Date(opensAt)) {
    throw HttpError.badRequest('وقت القفل لازم يكون بعد وقت الفتح');
  }
  const label = validate.text(payload.label, 'label', { max: 80, optional: true });
  const classId =
    payload.class_id === undefined || payload.class_id === null || payload.class_id === ''
      ? null
      : validate.id(payload.class_id, 'class_id');
  if (classId) {
    const teaches = db
      .prepare(
        `SELECT 1 FROM class_subjects cs WHERE cs.class_id = ? AND cs.teacher_id = ?
         UNION SELECT 1 FROM classes c WHERE c.id = ? AND c.homeroom_teacher_id = ?`
      )
      .get(classId, teacherId, classId, teacherId);
    if (!teaches) throw HttpError.badRequest('المدرس ده مش بيدرس الفصل ده');
  }

  const overlap = db
    .prepare(
      `SELECT id, opens_at, closes_at FROM attendance_sessions
       WHERE teacher_id = ? AND session_date = ? AND opens_at < ? AND closes_at > ?`
    )
    .get(teacherId, sessionDate, closesAt, opensAt);
  if (overlap) {
    throw HttpError.conflict('المدرس ده عنده حصة تانية في نفس الوقت', {
      session_id: overlap.id,
      opens_at: overlap.opens_at,
      closes_at: overlap.closes_at
    });
  }

  const info = db
    .prepare(
      `INSERT INTO attendance_sessions (teacher_id, class_id, session_date, opens_at, closes_at, label, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(teacherId, classId, sessionDate, opensAt, closesAt, label || null, actor.userId);
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'attendance_session.create', 'attendance_sessions', id, {
    teacher_id: teacherId,
    class_id: classId
  });
  return getSessionRow(id);
}

// The one place where a check-in is allowed: inside the session's window and
// inside the building's radius. Both are enforced here, not in the app, and the
// clock is the server's own - a request cannot bring its own time with it.
function assertWithinWindow(session, now, phase) {
  const opensAt = new Date(session.opens_at);
  const closesAt = new Date(session.closes_at);
  if (now < opensAt) {
    throw HttpError.badRequest(`${phase} لسه مفتحش`, { opens_at: session.opens_at });
  }
  if (now > closesAt) {
    throw HttpError.badRequest(`وقت ${phase} قفل`, { closes_at: session.closes_at });
  }
}

function assertInsideBuilding(place, latitude, longitude) {
  const distance = haversineMeters(latitude, longitude, place.latitude, place.longitude);
  if (distance > place.radius_meters) {
    throw HttpError.unprocessable('انت بعيد عن المبنى، والحضور بيتسجل من جوه المدرسة بس', {
      distance_meters: Math.round(distance),
      radius_meters: place.radius_meters
    });
  }
  return Math.round(distance);
}

// The office runs the school and is not one of the people being recorded, so
// it may record a check-in on any session. Everyone else may only record
// their own.
function assertOwnSession(actor, session) {
  if (actor.scope === 'all') return;
  if (!actor.teacherId || actor.teacherId !== session.teacher_id) {
    throw HttpError.forbidden('المدرس المسؤول عن الحصة هو اللي يسجل الحضور');
  }
}

function readPosition(actor, payload) {
  // The office records for someone whose phone cannot send a position, so the
  // building's own point stands in and the distance is zero.
  if (actor.scope === 'all' && (payload.latitude === undefined || payload.longitude === undefined)) {
    const place = settings.requireBuilding();
    return { latitude: place.latitude, longitude: place.longitude };
  }
  validate.requireFields(payload, ['latitude', 'longitude']);
  return {
    latitude: validate.decimal(payload.latitude, 'latitude', { min: -90, max: 90 }),
    longitude: validate.decimal(payload.longitude, 'longitude', { min: -180, max: 180 })
  };
}

function checkIn(actor, sessionId, payload) {
  const session = getSessionRow(sessionId);
  assertOwnSession(actor, session);
  const position = readPosition(actor, payload);
  const place = settings.requireBuilding();
  const now = new Date();

  if (actor.scope !== 'all') assertWithinWindow(session, now, 'تسجيل الحضور');
  const distance = assertInsideBuilding(place, position.latitude, position.longitude);

  const existing = db.prepare('SELECT * FROM teacher_attendance WHERE session_id = ?').get(sessionId);
  if (existing && existing.check_in_at) {
    throw HttpError.conflict('سجلت حضورك في الحصة دي قبل كده', { check_in_at: existing.check_in_at });
  }

  const minutesSinceOpen = Math.max(0, Math.round((now - new Date(session.opens_at)) / 60000));
  const late = minutesSinceOpen > config.attendanceGraceMinutes;
  const status = late ? 'late' : 'present';

  if (existing) {
    db.prepare(
      `UPDATE teacher_attendance
       SET check_in_at = ?, check_in_latitude = ?, check_in_longitude = ?, check_in_distance_m = ?,
           status = ?, minutes_late = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE session_id = ?`
    ).run(now.toISOString(), position.latitude, position.longitude, distance, status, late ? minutesSinceOpen : 0, sessionId);
  } else {
    db.prepare(
      `INSERT INTO teacher_attendance
        (session_id, teacher_id, check_in_at, check_in_latitude, check_in_longitude, check_in_distance_m, status, minutes_late)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sessionId,
      session.teacher_id,
      now.toISOString(),
      position.latitude,
      position.longitude,
      distance,
      status,
      late ? minutesSinceOpen : 0
    );
  }

  audit.record(actor.userId, 'attendance.check_in', 'attendance_sessions', sessionId, { distance_m: distance });
  return getSessionRow(sessionId);
}

function checkOut(actor, sessionId, payload) {
  const session = getSessionRow(sessionId);
  assertOwnSession(actor, session);
  const position = readPosition(actor, payload);
  const place = settings.requireBuilding();
  const now = new Date();

  const record = db.prepare('SELECT * FROM teacher_attendance WHERE session_id = ?').get(sessionId);
  if (!record || !record.check_in_at) {
    throw HttpError.badRequest('سجل حضورك الأول قبل الانصراف');
  }
  if (record.check_out_at) {
    throw HttpError.conflict('سجلت انصرافك في الحصة دي قبل كده', { check_out_at: record.check_out_at });
  }

  if (actor.scope !== 'all') assertWithinWindow(session, now, 'تسجيل الانصراف');
  const distance = assertInsideBuilding(place, position.latitude, position.longitude);

  db.prepare(
    `UPDATE teacher_attendance
     SET check_out_at = ?, check_out_latitude = ?, check_out_longitude = ?, check_out_distance_m = ?,
         status = 'checked_out', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE session_id = ?`
  ).run(now.toISOString(), position.latitude, position.longitude, distance, sessionId);

  audit.record(actor.userId, 'attendance.check_out', 'attendance_sessions', sessionId, { distance_m: distance });
  return getSessionRow(sessionId);
}

function myAttendance(actor, query) {
  const params = [actor.teacherId];
  let extra = '';
  if (query.from) {
    extra += ' AND s.session_date >= ?';
    params.push(validate.dateOnly(query.from, 'from'));
  }
  if (query.to) {
    extra += ' AND s.session_date <= ?';
    params.push(validate.dateOnly(query.to, 'to'));
  }
  return db
    .prepare(`${sessionSelect} WHERE s.teacher_id = ?${extra} ORDER BY s.session_date DESC, s.opens_at DESC`)
    .all(...params);
}

function summary(actor, query) {
  if (actor.scope !== 'all') {
    throw HttpError.forbidden('ملخص الحضور لكل المدرسة متاح للأدوار اللي بتغطي المدرسة كلها');
  }
  const from = query.from ? validate.dateOnly(query.from, 'from') : `${todayString().slice(0, 7)}-01`;
  const to = query.to ? validate.dateOnly(query.to, 'to') : todayString();

  return db
    .prepare(
      `SELECT t.id AS teacher_id, u.full_name AS teacher, t.employee_code,
              COUNT(s.id) AS sessions,
              SUM(CASE WHEN ta.check_in_at IS NOT NULL AND ta.minutes_late = 0 THEN 1 ELSE 0 END) AS on_time,
              SUM(CASE WHEN ta.minutes_late > 0 THEN 1 ELSE 0 END) AS late,
              SUM(CASE WHEN ta.check_in_at IS NULL THEN 1 ELSE 0 END) AS missing,
              SUM(CASE WHEN ta.check_out_at IS NOT NULL THEN 1 ELSE 0 END) AS checked_out
       FROM attendance_sessions s
       JOIN teachers t ON t.id = s.teacher_id
       JOIN users u ON u.id = t.user_id
       LEFT JOIN teacher_attendance ta ON ta.session_id = s.id
       WHERE s.session_date BETWEEN ? AND ?
       GROUP BY t.id
       ORDER BY u.full_name`
    )
    .all(from, to)
    .map((row) => ({ ...row, from, to }));
}

module.exports = { listSessions, getSession, createSession, checkIn, checkOut, myAttendance, summary };
