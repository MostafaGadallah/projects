'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const access = require('./access');

const studentSelect = `
  SELECT s.id AS student_id, s.user_id, u.full_name, u.email, u.phone, s.student_code,
         s.date_of_birth, s.grade_level,
         (SELECT c.name FROM enrollments e JOIN classes c ON c.id = e.class_id
          WHERE e.student_id = s.id AND e.status = 'active' LIMIT 1) AS class_name,
         (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active' LIMIT 1) AS class_id
  FROM students s
  JOIN users u ON u.id = s.user_id
`;

function listStudents(actor, query) {
  if (!['all', 'classes', 'assigned'].includes(actor.scope)) {
    throw HttpError.forbidden('استعراض الطلاب متاح للأدوار اللي بتغطي المدرسة أو فصولها');
  }
  const { limit, offset } = validate.paging(query);
  const clauses = ['1 = 1'];
  const params = [];

  if (actor.scope === 'classes') {
    clauses.push(`s.id IN (
      SELECT e.student_id FROM enrollments e JOIN classes c ON c.id = e.class_id
      WHERE e.status = 'active'
        AND (c.homeroom_teacher_id = ?
             OR EXISTS (SELECT 1 FROM class_subjects cs WHERE cs.class_id = c.id AND cs.teacher_id = ?)))`);
    params.push(actor.teacherId, actor.teacherId);
  }
  if (actor.scope === 'assigned') {
    clauses.push(`s.id IN (
      SELECT e.student_id FROM enrollments e
      JOIN supervisor_assignments sa ON sa.class_id = e.class_id
      WHERE e.status = 'active' AND sa.user_id = ?)`);
    params.push(actor.userId);
  }
  if (query.class_id) {
    clauses.push(`s.id IN (SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active')`);
    params.push(validate.id(query.class_id, 'class_id'));
  }
  if (query.search) {
    clauses.push('(u.full_name LIKE ? OR s.student_code LIKE ?)');
    const term = `%${query.search}%`;
    params.push(term, term);
  }

  const where = `WHERE ${clauses.join(' AND ')}`;
  const rows = db
    .prepare(`${studentSelect} ${where} ORDER BY u.full_name LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const total = db
    .prepare(`SELECT COUNT(*) AS n FROM students s JOIN users u ON u.id = s.user_id ${where}`)
    .get(...params).n;
  return { students: rows, total, limit, offset };
}

function getStudent(actor, studentId) {
  access.assertStudentAccess(actor, studentId);
  const student = db.prepare(`${studentSelect} WHERE s.id = ?`).get(studentId);
  if (!student) throw HttpError.notFound('مفيش طالب بالرقم ده');

  const classes = db
    .prepare(
      `SELECT c.id, c.name, c.grade_level, c.room, e.status, e.enrolled_on,
              (SELECT GROUP_CONCAT(sb.name, ', ') FROM class_subjects cs JOIN subjects sb ON sb.id = cs.subject_id
               WHERE cs.class_id = c.id) AS subjects
       FROM enrollments e JOIN classes c ON c.id = e.class_id
       WHERE e.student_id = ? ORDER BY c.name`
    )
    .all(studentId);

  const result = { ...student, classes };

  // Contact details of a child's guardians belong to the admin office and to
  // that child's own parent, not to every teacher who sees the student.
  if (actor.scope === 'all' || (actor.scope === 'children' && access.isChildOf(actor.parentId, studentId))) {
    result.guardians = db
      .prepare(
        `SELECT p.id AS parent_id, u.full_name, u.email, u.phone, ps.relationship, ps.is_primary_contact
         FROM parent_students ps
         JOIN parents p ON p.id = ps.parent_id
         JOIN users u ON u.id = p.user_id
         WHERE ps.student_id = ?`
      )
      .all(studentId)
      .map((row) => ({ ...row, is_primary_contact: Boolean(row.is_primary_contact) }));
  }

  return result;
}

function listTeachers(actor) {
  return db
    .prepare(
      `SELECT t.id AS teacher_id, t.user_id, u.full_name, u.email, u.phone, t.employee_code,
              t.specialization, t.hired_on,
              (SELECT COUNT(*) FROM class_subjects cs WHERE cs.teacher_id = t.id) AS subject_count,
              (SELECT COUNT(*) FROM classes c WHERE c.homeroom_teacher_id = t.id) AS homeroom_count
       FROM teachers t JOIN users u ON u.id = t.user_id ORDER BY u.full_name`
    )
    .all();
}

function getTeacher(actor, teacherId) {
  if (actor.scope !== 'all' && actor.teacherId !== teacherId) {
    throw HttpError.forbidden('تقدر تشوف بيانات المدرس الخاصة بيك بس');
  }
  const teacher = db
    .prepare(
      `SELECT t.id AS teacher_id, t.user_id, u.full_name, u.email, u.phone, t.employee_code,
              t.specialization, t.hired_on
       FROM teachers t JOIN users u ON u.id = t.user_id WHERE t.id = ?`
    )
    .get(teacherId);
  if (!teacher) throw HttpError.notFound('مفيش مدرس بالرقم ده');

  teacher.teaching = db
    .prepare(
      `SELECT cs.id, s.name AS subject, s.code, c.id AS class_id, c.name AS class, cs.periods_per_week
       FROM class_subjects cs
       JOIN subjects s ON s.id = cs.subject_id
       JOIN classes c ON c.id = cs.class_id
       WHERE cs.teacher_id = ? ORDER BY c.name, s.name`
    )
    .all(teacherId);
  teacher.homeroom_of = db
    .prepare('SELECT id AS class_id, name FROM classes WHERE homeroom_teacher_id = ?')
    .all(teacherId);

  return teacher;
}

function getParent(actor, parentId) {
  if (actor.scope !== 'all' && actor.parentId !== parentId) {
    throw HttpError.forbidden('تقدر تشوف بيانات ولي الأمر الخاصة بيك بس');
  }
  const parent = db
    .prepare(
      `SELECT p.id AS parent_id, p.user_id, u.full_name, u.email, u.phone, p.occupation
       FROM parents p JOIN users u ON u.id = p.user_id WHERE p.id = ?`
    )
    .get(parentId);
  if (!parent) throw HttpError.notFound('مفيش ولي أمر بالرقم ده');
  parent.children = db
    .prepare(
      `SELECT s.id AS student_id, u.full_name, s.student_code, s.grade_level, ps.relationship, ps.is_primary_contact,
              (SELECT c.id FROM enrollments e JOIN classes c ON c.id = e.class_id
               WHERE e.student_id = s.id AND e.status = 'active' LIMIT 1) AS class_id,
              (SELECT c.name FROM enrollments e JOIN classes c ON c.id = e.class_id
               WHERE e.student_id = s.id AND e.status = 'active' LIMIT 1) AS class_name
       FROM parent_students ps
       JOIN students s ON s.id = ps.student_id
       JOIN users u ON u.id = s.user_id
       WHERE ps.parent_id = ?`
    )
    .all(parentId)
    .map((row) => ({ ...row, is_primary_contact: Boolean(row.is_primary_contact) }));
  return parent;
}

function myChildren(actor) {
  const children = access.childrenOf(actor.parentId);
  return children.map((child) => {
    const detail = db.prepare(`${studentSelect} WHERE s.id = ?`).get(child.id);
    return {
      student_id: child.id,
      full_name: child.full_name,
      student_code: child.student_code,
      relationship: child.relationship,
      class_name: detail ? detail.class_name : null,
      class_id: detail ? detail.class_id : null
    };
  });
}

function myClasses(actor) {
  if (actor.scope === 'assigned') {
    return { role: actor.roleKey, classes: access.assignedClasses(actor.userId) };
  }
  if (actor.teacherId) {
    return { role: actor.roleKey, classes: access.teacherClasses(actor.teacherId) };
  }
  if (actor.studentId) {
    return { role: actor.roleKey, classes: access.studentClasses(actor.studentId) };
  }
  throw HttpError.forbidden('الحساب ده مش ليه فصول خاصة بيه');
}

module.exports = { listStudents, getStudent, listTeachers, getTeacher, getParent, myChildren, myClasses };
