'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const access = require('./access');
const audit = require('../utils/audit');

const classSelect = `
  SELECT c.id, c.name, c.grade_level, c.room, c.capacity, c.academic_year_id,
         ay.name AS academic_year,
         ht.id AS homeroom_teacher_id,
         htu.full_name AS homeroom_teacher,
         (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AS student_count
  FROM classes c
  JOIN academic_years ay ON ay.id = c.academic_year_id
  LEFT JOIN teachers ht ON ht.id = c.homeroom_teacher_id
  LEFT JOIN users htu ON htu.id = ht.user_id
`;

function currentYear() {
  return db.prepare('SELECT * FROM academic_years WHERE is_current = 1').get() || null;
}

function listAcademicYears() {
  return db.prepare('SELECT * FROM academic_years ORDER BY starts_on DESC').all();
}

function createAcademicYear(actor, payload) {
  validate.requireFields(payload, ['name', 'starts_on', 'ends_on']);
  const name = validate.text(payload.name, 'name', { max: 40 });
  const startsOn = validate.dateOnly(payload.starts_on, 'starts_on');
  const endsOn = validate.dateOnly(payload.ends_on, 'ends_on');
  if (endsOn <= startsOn) throw HttpError.badRequest('تاريخ النهاية لازم يكون بعد تاريخ البداية');

  const run = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO academic_years (name, starts_on, ends_on, is_current) VALUES (?, ?, ?, 0)')
      .run(name, startsOn, endsOn);
    return Number(info.lastInsertRowid);
  });

  const id = run();
  audit.record(actor.userId, 'academic_year.create', 'academic_years', id, { name });
  return db.prepare('SELECT * FROM academic_years WHERE id = ?').get(id);
}

// The year's dates are announced late and change, so the office edits them at
// any time and every calculation follows.
function updateAcademicYear(actor, id, payload) {
  const yearId = validate.id(id, 'id');
  const year = db.prepare('SELECT * FROM academic_years WHERE id = ?').get(yearId);
  if (!year) throw HttpError.notFound('مفيش سنة دراسية بالرقم ده');
  const startsOn = payload.starts_on ? validate.dateOnly(payload.starts_on, 'starts_on') : year.starts_on;
  const endsOn = payload.ends_on ? validate.dateOnly(payload.ends_on, 'ends_on') : year.ends_on;
  if (endsOn < startsOn) throw HttpError.badRequest('نهاية السنة لازم تكون بعد بدايتها');
  db.prepare('UPDATE academic_years SET starts_on = ?, ends_on = ? WHERE id = ?').run(startsOn, endsOn, yearId);
  audit.record(actor.userId, 'academic_year.update', 'academic_years', yearId, { starts_on: startsOn, ends_on: endsOn });
  return db.prepare('SELECT * FROM academic_years WHERE id = ?').get(yearId);
}

function setCurrentAcademicYear(actor, id) {
  const year = db.prepare('SELECT * FROM academic_years WHERE id = ?').get(id);
  if (!year) throw HttpError.notFound('مفيش سنة دراسية بالرقم ده');
  const run = db.transaction(() => {
    db.prepare('UPDATE academic_years SET is_current = 0').run();
    db.prepare('UPDATE academic_years SET is_current = 1 WHERE id = ?').run(id);
  });
  run();
  audit.record(actor.userId, 'academic_year.set_current', 'academic_years', id, null);
  return db.prepare('SELECT * FROM academic_years WHERE id = ?').get(id);
}

function listSubjects() {
  return db
    .prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM class_subjects cs WHERE cs.subject_id = s.id) AS class_count
       FROM subjects s ORDER BY s.name`
    )
    .all();
}

function createSubject(actor, payload) {
  validate.requireFields(payload, ['name', 'code']);
  const name = validate.text(payload.name, 'name', { max: 80 });
  const code = validate.text(payload.code, 'code', { max: 20 }).toUpperCase();
  const description = validate.text(payload.description, 'description', { max: 500, optional: true });
  const info = db
    .prepare('INSERT INTO subjects (name, code, description) VALUES (?, ?, ?)')
    .run(name, code, description || null);
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'subject.create', 'subjects', id, { name, code });
  return db.prepare('SELECT * FROM subjects WHERE id = ?').get(id);
}

function updateSubject(actor, id, payload) {
  const subject = db.prepare('SELECT * FROM subjects WHERE id = ?').get(id);
  if (!subject) throw HttpError.notFound('مفيش مادة بالرقم ده');
  const name = payload.name !== undefined ? validate.text(payload.name, 'name', { max: 80 }) : subject.name;
  const code =
    payload.code !== undefined ? validate.text(payload.code, 'code', { max: 20 }).toUpperCase() : subject.code;
  const description =
    payload.description !== undefined
      ? validate.text(payload.description, 'description', { max: 500, optional: true }) || null
      : subject.description;
  db.prepare('UPDATE subjects SET name = ?, code = ?, description = ? WHERE id = ?').run(name, code, description, id);
  audit.record(actor.userId, 'subject.update', 'subjects', id, null);
  return db.prepare('SELECT * FROM subjects WHERE id = ?').get(id);
}

function deleteSubject(actor, id) {
  const subject = db.prepare('SELECT * FROM subjects WHERE id = ?').get(id);
  if (!subject) throw HttpError.notFound('مفيش مادة بالرقم ده');
  db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
  audit.record(actor.userId, 'subject.delete', 'subjects', id, { name: subject.name });
  return { id, deleted: true };
}

function listClasses(actor, query) {
  let rows = [];

  if (actor.scope === 'all') {
    rows = db.prepare(`${classSelect} ORDER BY c.grade_level, c.name`).all();
  } else if (actor.scope === 'classes') {
    const ids = access.teacherClasses(actor.teacherId).map((row) => row.id);
    if (ids.length) {
      rows = db
        .prepare(`${classSelect} WHERE c.id IN (${ids.map(() => '?').join(',')}) ORDER BY c.grade_level, c.name`)
        .all(...ids);
    }
  } else if (actor.scope === 'assigned') {
    const ids = access.assignedClasses(actor.userId).map((row) => row.id);
    if (ids.length) {
      rows = db
        .prepare(`${classSelect} WHERE c.id IN (${ids.map(() => '?').join(',')}) ORDER BY c.grade_level, c.name`)
        .all(...ids);
    }
  } else if (actor.scope === 'self') {
    const ids = access.studentClasses(actor.studentId).map((row) => row.id);
    if (ids.length) {
      rows = db.prepare(`${classSelect} WHERE c.id IN (${ids.map(() => '?').join(',')}) ORDER BY c.name`).all(...ids);
    }
  } else if (actor.scope === 'children') {
    const children = access.childrenOf(actor.parentId).map((child) => child.id);
    if (children.length) {
      rows = db
        .prepare(
          `${classSelect} WHERE c.id IN (
             SELECT class_id FROM enrollments WHERE student_id IN (${children.map(() => '?').join(',')})
               AND status = 'active'
           ) ORDER BY c.grade_level, c.name`
        )
        .all(...children);
    }
  }

  if (query.grade_level) {
    const grade = validate.integer(query.grade_level, 'grade_level', { min: 1, max: 12 });
    rows = rows.filter((row) => row.grade_level === grade);
  }
  return rows;
}

function getClass(actor, id) {
  const klass = db.prepare(`${classSelect} WHERE c.id = ?`).get(id);
  if (!klass) throw HttpError.notFound('مفيش فصل بالرقم ده');
  access.assertClassAccess(actor, id);

  const subjects = db
    .prepare(
      `SELECT cs.id, cs.subject_id, s.name AS subject, s.code, cs.teacher_id,
              tu.full_name AS teacher, cs.periods_per_week
       FROM class_subjects cs
       JOIN subjects s ON s.id = cs.subject_id
       LEFT JOIN teachers t ON t.id = cs.teacher_id
       LEFT JOIN users tu ON tu.id = t.user_id
       WHERE cs.class_id = ?
       ORDER BY s.name`
    )
    .all(id);

  return { ...klass, subjects };
}

function createClass(actor, payload) {
  validate.requireFields(payload, ['name', 'grade_level']);
  const name = validate.text(payload.name, 'name', { max: 60 });
  const gradeLevel = validate.integer(payload.grade_level, 'grade_level', { min: 1, max: 12 });
  const room = validate.text(payload.room, 'room', { max: 30, optional: true });
  const capacity = validate.integer(payload.capacity, 'capacity', { min: 1, max: 200, optional: true }) || 30;

  let academicYearId = payload.academic_year_id
    ? validate.id(payload.academic_year_id, 'academic_year_id')
    : null;
  if (!academicYearId) {
    const year = currentYear();
    if (!year) throw HttpError.badRequest('مفيش سنة دراسية حالية، اعمل واحدة الأول');
    academicYearId = year.id;
  }
  if (!db.prepare('SELECT 1 FROM academic_years WHERE id = ?').get(academicYearId)) {
    throw HttpError.badRequest('السنة الدراسية دي مش موجودة');
  }

  let homeroomTeacherId = null;
  if (payload.homeroom_teacher_id) {
    homeroomTeacherId = validate.id(payload.homeroom_teacher_id, 'homeroom_teacher_id');
    if (!db.prepare('SELECT 1 FROM teachers WHERE id = ?').get(homeroomTeacherId)) {
      throw HttpError.badRequest('مدرس الفصل ده مش موجود');
    }
  }

  const info = db
    .prepare(
      'INSERT INTO classes (academic_year_id, name, grade_level, room, homeroom_teacher_id, capacity) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(academicYearId, name, gradeLevel, room || null, homeroomTeacherId, capacity);
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'class.create', 'classes', id, { name, grade_level: gradeLevel });
  return db.prepare(`${classSelect} WHERE c.id = ?`).get(id);
}

function updateClass(actor, id, payload) {
  const klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(id);
  if (!klass) throw HttpError.notFound('مفيش فصل بالرقم ده');

  const name = payload.name !== undefined ? validate.text(payload.name, 'name', { max: 60 }) : klass.name;
  const room =
    payload.room !== undefined ? validate.text(payload.room, 'room', { max: 30, optional: true }) || null : klass.room;
  const capacity =
    payload.capacity !== undefined
      ? validate.integer(payload.capacity, 'capacity', { min: 1, max: 200 })
      : klass.capacity;
  let homeroom = klass.homeroom_teacher_id;
  if (payload.homeroom_teacher_id !== undefined) {
    if (payload.homeroom_teacher_id === null) {
      homeroom = null;
    } else {
      homeroom = validate.id(payload.homeroom_teacher_id, 'homeroom_teacher_id');
      if (!db.prepare('SELECT 1 FROM teachers WHERE id = ?').get(homeroom)) {
        throw HttpError.badRequest('مدرس الفصل ده مش موجود');
      }
    }
  }

  db.prepare('UPDATE classes SET name = ?, room = ?, capacity = ?, homeroom_teacher_id = ? WHERE id = ?').run(
    name,
    room,
    capacity,
    homeroom,
    id
  );
  audit.record(actor.userId, 'class.update', 'classes', id, null);
  return db.prepare(`${classSelect} WHERE c.id = ?`).get(id);
}

function listClassStudents(actor, classId) {
  // A class roster is staff information: the office and the teachers who take
  // that class. A parent sees their own child, not every child in the room.
  if (!['all', 'classes', 'assigned'].includes(actor.scope)) {
    throw HttpError.forbidden('كشف الفصل متاح للإدارة ولمدرسين الفصل ده');
  }
  getClass(actor, classId);
  return db
    .prepare(
      `SELECT s.id AS student_id, u.id AS user_id, u.full_name, u.email, s.student_code, s.grade_level,
              e.id AS enrollment_id, e.status, e.enrolled_on
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN users u ON u.id = s.user_id
       WHERE e.class_id = ?
       ORDER BY u.full_name`
    )
    .all(classId);
}

function assignSubject(actor, classId, payload) {
  validate.requireFields(payload, ['subject_id']);
  const klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId);
  if (!klass) throw HttpError.notFound('مفيش فصل بالرقم ده');
  const subjectId = validate.id(payload.subject_id, 'subject_id');
  if (!db.prepare('SELECT 1 FROM subjects WHERE id = ?').get(subjectId)) {
    throw HttpError.badRequest('المادة دي مش موجودة');
  }
  let teacherId = null;
  if (payload.teacher_id) {
    teacherId = validate.id(payload.teacher_id, 'teacher_id');
    if (!db.prepare('SELECT 1 FROM teachers WHERE id = ?').get(teacherId)) {
      throw HttpError.badRequest('المدرس ده مش موجود');
    }
  }
  const periods = validate.integer(payload.periods_per_week, 'periods_per_week', {
    min: 1,
    max: 20,
    optional: true
  }) || 3;

  db.prepare(
    `INSERT INTO class_subjects (class_id, subject_id, teacher_id, periods_per_week)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (class_id, subject_id)
     DO UPDATE SET teacher_id = excluded.teacher_id, periods_per_week = excluded.periods_per_week`
  ).run(classId, subjectId, teacherId, periods);
  audit.record(actor.userId, 'class_subject.assign', 'classes', classId, { subject_id: subjectId, teacher_id: teacherId });
  return getClass(actor, classId);
}

function removeSubject(actor, classId, subjectId) {
  const result = db
    .prepare('DELETE FROM class_subjects WHERE class_id = ? AND subject_id = ?')
    .run(classId, subjectId);
  if (!result.changes) throw HttpError.notFound('المادة دي مش متسجلة في الفصل ده');
  audit.record(actor.userId, 'class_subject.remove', 'classes', classId, { subject_id: subjectId });
  return { class_id: classId, subject_id: subjectId, removed: true };
}

function enrollStudent(actor, classId, payload) {
  validate.requireFields(payload, ['student_id']);
  const klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId);
  if (!klass) throw HttpError.notFound('مفيش فصل بالرقم ده');
  const studentId = validate.id(payload.student_id, 'student_id');
  if (!db.prepare('SELECT 1 FROM students WHERE id = ?').get(studentId)) {
    throw HttpError.badRequest('الطالب ده مش موجود');
  }

  const already = db
    .prepare(
      `SELECT e.id, c.name FROM enrollments e JOIN classes c ON c.id = e.class_id
       WHERE e.student_id = ? AND e.academic_year_id = ? AND e.status = 'active'`
    )
    .get(studentId, klass.academic_year_id);
  if (already) {
    throw HttpError.conflict('الطالب ده متسجل في فصل تاني السنة دي', { class: already.name });
  }

  const taken = db
    .prepare("SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ? AND status = 'active'")
    .get(classId).n;
  if (taken >= klass.capacity) throw HttpError.conflict('الفصل ده مليان', { capacity: klass.capacity });

  const info = db
    .prepare(
      "INSERT INTO enrollments (student_id, class_id, academic_year_id, status, enrolled_on) VALUES (?, ?, ?, 'active', ?)"
    )
    .run(studentId, classId, klass.academic_year_id, new Date().toISOString().slice(0, 10));
  const id = Number(info.lastInsertRowid);
  audit.record(actor.userId, 'enrollment.create', 'enrollments', id, { student_id: studentId, class_id: classId });
  return db
    .prepare(
      `SELECT e.*, u.full_name, s.student_code FROM enrollments e
       JOIN students s ON s.id = e.student_id JOIN users u ON u.id = s.user_id WHERE e.id = ?`
    )
    .get(id);
}

function withdrawEnrollment(actor, enrollmentId) {
  const row = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(enrollmentId);
  if (!row) throw HttpError.notFound('مفيش تسجيل بالرقم ده');
  db.prepare("UPDATE enrollments SET status = 'withdrawn' WHERE id = ?").run(enrollmentId);
  audit.record(actor.userId, 'enrollment.withdraw', 'enrollments', enrollmentId, null);
  return { ...row, status: 'withdrawn' };
}

module.exports = {
  currentYear,
  listAcademicYears,
  createAcademicYear,
  setCurrentAcademicYear,
  updateAcademicYear,
  listSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  listClasses,
  getClass,
  createClass,
  updateClass,
  listClassStudents,
  assignSubject,
  removeSubject,
  enrollStudent,
  withdrawEnrollment
};
