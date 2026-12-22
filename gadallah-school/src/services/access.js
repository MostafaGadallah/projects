'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');

// Everything here keys off the role's scope, not its name. A role added later
// picks one of the five scopes and inherits these rules as-is.

const teacherClassesStmt = db.prepare(`
  SELECT c.id, c.name
  FROM classes c
  WHERE c.homeroom_teacher_id = ?
     OR EXISTS (SELECT 1 FROM class_subjects cs WHERE cs.class_id = c.id AND cs.teacher_id = ?)
  ORDER BY c.name
`);

const studentClassesStmt = db.prepare(`
  SELECT c.id, c.name, e.status
  FROM enrollments e
  JOIN classes c ON c.id = e.class_id
  WHERE e.student_id = ? AND e.status = 'active'
  ORDER BY c.name
`);

const assignedClassesStmt = db.prepare(`
  SELECT c.id, c.name, c.grade_level
  FROM supervisor_assignments sa
  JOIN classes c ON c.id = sa.class_id
  WHERE sa.user_id = ?
  ORDER BY c.name
`);

const parentChildrenStmt = db.prepare(`
  SELECT s.id, u.full_name, s.student_code, ps.relationship, ps.is_primary_contact
  FROM parent_students ps
  JOIN students s ON s.id = ps.student_id
  JOIN users u ON u.id = s.user_id
  WHERE ps.parent_id = ?
  ORDER BY u.full_name
`);

const teacherTeachesStudentStmt = db.prepare(`
  SELECT 1
  FROM enrollments e
  JOIN classes c ON c.id = e.class_id
  WHERE e.student_id = ?
    AND e.status = 'active'
    AND (c.homeroom_teacher_id = ?
         OR EXISTS (SELECT 1 FROM class_subjects cs WHERE cs.class_id = c.id AND cs.teacher_id = ?))
  LIMIT 1
`);

const teacherClassAccessStmt = db.prepare(`
  SELECT 1 FROM classes c
  WHERE c.id = ?
    AND (c.homeroom_teacher_id = ?
         OR EXISTS (SELECT 1 FROM class_subjects cs WHERE cs.class_id = c.id AND cs.teacher_id = ?))
  LIMIT 1
`);

const studentClassAccessStmt = db.prepare(`
  SELECT 1 FROM enrollments WHERE class_id = ? AND student_id = ? AND status = 'active' LIMIT 1
`);

const parentClassAccessStmt = db.prepare(`
  SELECT 1
  FROM enrollments e
  JOIN parent_students ps ON ps.student_id = e.student_id
  WHERE e.class_id = ? AND ps.parent_id = ? AND e.status = 'active'
  LIMIT 1
`);

const assignedClassAccessStmt = db.prepare(
  'SELECT 1 FROM supervisor_assignments WHERE class_id = ? AND user_id = ? LIMIT 1'
);

const assignedStudentAccessStmt = db.prepare(`
  SELECT 1
  FROM enrollments e
  JOIN supervisor_assignments sa ON sa.class_id = e.class_id
  WHERE e.student_id = ? AND e.status = 'active' AND sa.user_id = ?
  LIMIT 1
`);

// The bus supervisor reads the bus and nothing else on the money side. It is
// not a scope of its own: the role holds invoices.read so it can see the bus
// fee and the invoices that fee created, and this is what keeps the rest of the
// school's fees and invoices out of that read.
function readsBusOnly(actor) {
  return Boolean(
    actor && actor.can('bus.manage') && !actor.can('fees.manage') && !actor.can('invoices.manage')
  );
}

function teacherClasses(teacherId) {
  if (!teacherId) return [];
  return teacherClassesStmt.all(teacherId, teacherId);
}

function studentClasses(studentId) {
  if (!studentId) return [];
  return studentClassesStmt.all(studentId);
}

function assignedClasses(userId) {
  if (!userId) return [];
  return assignedClassesStmt.all(userId);
}

function childrenOf(parentId) {
  if (!parentId) return [];
  return parentChildrenStmt.all(parentId);
}

function isChildOf(parentId, studentId) {
  if (!parentId) return false;
  return Boolean(
    db.prepare('SELECT 1 FROM parent_students WHERE parent_id = ? AND student_id = ? LIMIT 1').get(parentId, studentId)
  );
}

function canAccessStudent(actor, studentId) {
  switch (actor.scope) {
    case 'all':
      return true;
    case 'self':
      return actor.studentId === studentId;
    case 'children':
      return isChildOf(actor.parentId, studentId);
    case 'classes':
      return Boolean(teacherTeachesStudentStmt.get(studentId, actor.teacherId, actor.teacherId));
    case 'assigned':
      return Boolean(assignedStudentAccessStmt.get(studentId, actor.userId));
    default:
      return false;
  }
}

function assertStudentAccess(actor, studentId) {
  if (!canAccessStudent(actor, studentId)) {
    throw HttpError.forbidden('مش مسموح لك تشوف الطالب ده');
  }
  return studentId;
}

function canAccessClass(actor, classId) {
  switch (actor.scope) {
    case 'all':
      return true;
    case 'classes':
      return Boolean(teacherClassAccessStmt.get(classId, actor.teacherId, actor.teacherId));
    case 'self':
      return Boolean(studentClassAccessStmt.get(classId, actor.studentId));
    case 'children':
      return Boolean(parentClassAccessStmt.get(classId, actor.parentId));
    case 'assigned':
      return Boolean(assignedClassAccessStmt.get(classId, actor.userId));
    default:
      return false;
  }
}

function assertClassAccess(actor, classId) {
  if (!canAccessClass(actor, classId)) {
    throw HttpError.forbidden('مش مسموح لك تشوف الفصل ده');
  }
  return classId;
}

// Admins (scope "all") may change any class; everyone else only the classes
// their scope already reaches.
function assertCanManageClass(actor, classId) {
  if (actor.scope === 'all') return classId;
  if (canAccessClass(actor, classId)) return classId;
  throw HttpError.forbidden('تقدر تعدل مواد الفصول اللي بتدرّسها انت بس');
}

module.exports = {
  readsBusOnly,
  teacherClasses,
  studentClasses,
  assignedClasses,
  childrenOf,
  isChildOf,
  canAccessStudent,
  assertStudentAccess,
  canAccessClass,
  assertClassAccess,
  assertCanManageClass
};
