'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const access = require('./access');
const { hashPassword, verifyPassword } = require('../utils/password');
const audit = require('../utils/audit');

// Which profile row a role needs, based on its scope rather than its name, so a
// role added later works as soon as it picks a scope. The "all" and "assigned"
// scopes need no profile row of their own.
const PROFILE_FOR_SCOPE = { self: 'student', classes: 'teacher', children: 'parent' };
const PROFILE_TABLE = { student: 'students', teacher: 'teachers', parent: 'parents' };
const GENERAL_SUPERVISOR = 'general_supervisor';

const userSelect = `
  SELECT u.id, u.role_id, r.key AS role, r.name AS role_name, r.scope AS role_scope,
         u.full_name, u.email, u.phone, u.is_active, u.created_at, u.updated_at
  FROM users u JOIN roles r ON r.id = u.role_id
`;

const insertUser = db.prepare(
  'INSERT INTO users (role_id, full_name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)'
);
const insertStudent = db.prepare(
  'INSERT INTO students (user_id, student_code, date_of_birth, grade_level) VALUES (?, ?, ?, ?)'
);
const insertTeacher = db.prepare(
  'INSERT INTO teachers (user_id, employee_code, specialization, hired_on) VALUES (?, ?, ?, ?)'
);
const insertParent = db.prepare('INSERT INTO parents (user_id, occupation) VALUES (?, ?)');
const linkChild = db.prepare(
  'INSERT INTO parent_students (parent_id, student_id, relationship, is_primary_contact) VALUES (?, ?, ?, ?)'
);
const insertEnrollment = db.prepare(
  "INSERT INTO enrollments (student_id, class_id, academic_year_id, status, enrolled_on) VALUES (?, ?, ?, 'active', ?)"
);

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    role: row.role,
    role_name: row.role_name,
    role_scope: row.role_scope,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    is_active: Boolean(row.is_active),
    created_at: row.created_at
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function loadProfile(row) {
  if (!row) return null;

  if (row.role_scope === 'self') {
    const student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(row.id);
    const classes = student
      ? db
          .prepare(
            `SELECT c.id, c.name, e.status FROM enrollments e JOIN classes c ON c.id = e.class_id
             WHERE e.student_id = ? ORDER BY c.name`
          )
          .all(student.id)
      : [];
    return {
      user: publicUser(row),
      profile: student
        ? {
            student_id: student.id,
            student_code: student.student_code,
            date_of_birth: student.date_of_birth,
            grade_level: student.grade_level,
            classes
          }
        : null
    };
  }

  if (row.role_scope === 'classes') {
    const teacher = db.prepare('SELECT * FROM teachers WHERE user_id = ?').get(row.id);
    const teaching = teacher
      ? db
          .prepare(
            `SELECT cs.id, s.name AS subject, c.name AS class, c.id AS class_id, cs.periods_per_week
             FROM class_subjects cs
             JOIN subjects s ON s.id = cs.subject_id
             JOIN classes c ON c.id = cs.class_id
             WHERE cs.teacher_id = ? ORDER BY c.name, s.name`
          )
          .all(teacher.id)
      : [];
    return {
      user: publicUser(row),
      profile: teacher
        ? {
            employee_code: teacher.employee_code,
            specialization: teacher.specialization,
            hired_on: teacher.hired_on,
            teaching
          }
        : null
    };
  }

  if (row.role_scope === 'children') {
    const parent = db.prepare('SELECT * FROM parents WHERE user_id = ?').get(row.id);
    const children = parent
      ? db
          .prepare(
            `SELECT s.id AS student_id, u.full_name, s.student_code, ps.relationship, ps.is_primary_contact
             FROM parent_students ps
             JOIN students s ON s.id = ps.student_id
             JOIN users u ON u.id = s.user_id
             WHERE ps.parent_id = ? ORDER BY u.full_name`
          )
          .all(parent.id)
          .map((child) => ({ ...child, is_primary_contact: Boolean(child.is_primary_contact) }))
      : [];
    return { user: publicUser(row), profile: parent ? { occupation: parent.occupation, children } : null };
  }

  // A floor supervisor is defined by the classes assigned to them.
  if (row.role_scope === 'assigned') {
    return { user: publicUser(row), profile: { classes: access.assignedClasses(row.id) } };
  }

  return { user: publicUser(row), profile: null };
}

function getUser(actor, userId) {
  const row = db.prepare(`${userSelect} WHERE u.id = ?`).get(userId);
  if (!row) throw HttpError.notFound('مفيش حساب بالرقم ده');
  if (actor.userId !== row.id && !actor.can('users.manage')) {
    throw HttpError.forbidden('تقدر تشوف حسابك انت بس');
  }
  return loadProfile(row);
}

function listUsers(query) {
  const { limit, offset } = validate.paging(query);
  const clauses = [];
  const params = [];

  if (query.role) {
    clauses.push('r.key = ?');
    params.push(validate.text(query.role, 'role', { max: 40 }));
  }
  if (query.search) {
    clauses.push('(u.full_name LIKE ? OR u.email LIKE ?)');
    const term = `%${query.search}%`;
    params.push(term, term);
  }
  if (query.is_active !== undefined && query.is_active !== '') {
    clauses.push('u.is_active = ?');
    params.push(validate.bool(query.is_active, 'is_active') ? 1 : 0);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`${userSelect} ${where} ORDER BY r.id, u.full_name LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  const total = db
    .prepare(`SELECT COUNT(*) AS n FROM users u JOIN roles r ON r.id = u.role_id ${where}`)
    .get(...params).n;

  return { users: rows.map(publicUser), total, limit, offset };
}

// --- who can still run the school -----------------------------------------
// Counted by permission, not by role name, so a second role allowed to manage
// accounts also counts as an admin the school can still sign in with.
function managersLeft(excludeUserId) {
  return db
    .prepare(
      `SELECT COUNT(DISTINCT u.id) AS n
       FROM users u
       JOIN role_permissions rp ON rp.role_id = u.role_id
       JOIN permissions p ON p.id = rp.permission_id
       WHERE u.is_active = 1 AND p.key IN ('*', 'users.manage') AND u.id <> ?`
    )
    .get(excludeUserId || 0).n;
}

function roleManagesAccounts(roleId) {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id
         WHERE rp.role_id = ? AND p.key IN ('*', 'users.manage') LIMIT 1`
      )
      .get(roleId)
  );
}

function assertNotLastManager(row, action) {
  if (!row.is_active || !roleManagesAccounts(row.role_id)) return;
  if (managersLeft(row.id) > 0) return;
  throw HttpError.conflict(`ده آخر حساب يقدر يدير المدرسة، فمينفعش ${action}. ضيف حساب إدارة تاني الأول.`);
}

function assertSingleGeneralSupervisor(roleKey, excludeUserId) {
  if (roleKey !== GENERAL_SUPERVISOR) return;
  const other = db
    .prepare(
      `SELECT u.id, u.full_name FROM users u JOIN roles r ON r.id = u.role_id
       WHERE r.key = ? AND u.is_active = 1 AND u.id <> ? LIMIT 1`
    )
    .get(GENERAL_SUPERVISOR, excludeUserId || 0);
  if (other) {
    throw HttpError.conflict('فيه مشرف عام بالفعل، والمدرسة ليها مشرف عام واحد.', { user_id: other.id });
  }
}

function assertSeatAvailable(klass) {
  const taken = db
    .prepare("SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ? AND status = 'active'")
    .get(klass.id).n;
  if (taken >= klass.capacity) {
    throw HttpError.conflict('الفصل ده مليان', { class_id: klass.id, capacity: klass.capacity });
  }
}

// --- profile rows ----------------------------------------------------------
function readProfileInputs(payload) {
  const inputs = { student: null, teacher: null, parent: null };

  if (payload.student) {
    const student = validate.body(payload.student);
    student.student_code = validate.text(student.student_code, 'student.student_code', { max: 30 });
    student.date_of_birth = validate.dateOnly(student.date_of_birth, 'student.date_of_birth');
    student.grade_level = validate.integer(student.grade_level, 'student.grade_level', { min: 1, max: 12 });
    if (student.class_id !== undefined && student.class_id !== null) {
      student.class_id = validate.id(student.class_id, 'student.class_id');
    }
    inputs.student = student;
  }

  if (payload.teacher) {
    const teacher = validate.body(payload.teacher);
    teacher.employee_code = validate.text(teacher.employee_code, 'teacher.employee_code', { max: 30 });
    teacher.specialization = validate.text(teacher.specialization, 'teacher.specialization', {
      max: 120,
      optional: true
    });
    teacher.hired_on = teacher.hired_on ? validate.dateOnly(teacher.hired_on, 'teacher.hired_on') : null;
    inputs.teacher = teacher;
  }

  if (payload.parent) {
    const parent = validate.body(payload.parent);
    parent.occupation = validate.text(parent.occupation, 'parent.occupation', { max: 120, optional: true });
    parent.children = parent.children || [];
    if (!Array.isArray(parent.children)) {
      throw HttpError.badRequest('parent.children لازم تكون قائمة من { student_id }');
    }
    parent.children = parent.children.map((child) => ({
      student_id: validate.id(child.student_id, 'parent.children[].student_id'),
      relationship: validate.text(child.relationship || 'guardian', 'parent.children[].relationship', { max: 40 }),
      is_primary_contact: child.is_primary_contact
        ? validate.bool(child.is_primary_contact, 'is_primary_contact')
        : false
    }));
    inputs.parent = parent;
  }

  return inputs;
}

// Writes the profile row that the account's scope needs, with the same rules
// whether the account is being created or moved onto another role.
function writeProfile(userId, kind, input) {
  if (kind === 'student') {
    insertStudent.run(userId, input.student_code, input.date_of_birth, input.grade_level);
    if (input.class_id) {
      const klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(input.class_id);
      if (!klass) throw HttpError.badRequest('الفصل ده مش موجود');
      assertSeatAvailable(klass);
      const studentId = db.prepare('SELECT id FROM students WHERE user_id = ?').get(userId).id;
      insertEnrollment.run(studentId, klass.id, klass.academic_year_id, today());
    }
    return;
  }

  if (kind === 'teacher') {
    insertTeacher.run(userId, input.employee_code, input.specialization || null, input.hired_on);
    return;
  }

  if (kind === 'parent') {
    const parentId = Number(insertParent.run(userId, input.occupation || null).lastInsertRowid);
    for (const child of input.children) {
      if (!db.prepare('SELECT 1 FROM students WHERE id = ?').get(child.student_id)) {
        throw HttpError.badRequest(`مفيش طالب بالرقم ${child.student_id}`);
      }
      linkChild.run(parentId, child.student_id, child.relationship, child.is_primary_contact ? 1 : 0);
    }
  }
}

// A profile row from the account's old role is only removed when nothing else
// points at it. Anything with history behind it (a student with enrolments, a
// teacher with sessions) stays in place, and the audit trail says so.
function profileHasHistory(kind, row) {
  if (kind === 'student') {
    const used =
      db.prepare('SELECT COUNT(*) AS n FROM enrollments WHERE student_id = ?').get(row.id).n +
      db.prepare('SELECT COUNT(*) AS n FROM parent_students WHERE student_id = ?').get(row.id).n;
    return used > 0;
  }
  if (kind === 'teacher') {
    const used =
      db.prepare('SELECT COUNT(*) AS n FROM attendance_sessions WHERE teacher_id = ?').get(row.id).n +
      db.prepare('SELECT COUNT(*) AS n FROM class_subjects WHERE teacher_id = ?').get(row.id).n +
      db.prepare('SELECT COUNT(*) AS n FROM classes WHERE homeroom_teacher_id = ?').get(row.id).n;
    return used > 0;
  }
  if (kind === 'parent') {
    return db.prepare('SELECT COUNT(*) AS n FROM parent_students WHERE parent_id = ?').get(row.id).n > 0;
  }
  return true;
}

function retireProfileIfUnused(userId, kind) {
  if (!kind) return false;
  const row = db.prepare(`SELECT * FROM ${PROFILE_TABLE[kind]} WHERE user_id = ?`).get(userId);
  if (!row) return false;
  if (profileHasHistory(kind, row)) return false;
  db.prepare(`DELETE FROM ${PROFILE_TABLE[kind]} WHERE id = ?`).run(row.id);
  return true;
}

async function createUser(actor, payload) {
  validate.body(payload);
  const roleKey = validate.text(payload.role, 'role', { max: 40 }).toLowerCase();
  const role = db.prepare('SELECT * FROM roles WHERE key = ?').get(roleKey);
  if (!role) {
    const known = db.prepare('SELECT key FROM roles ORDER BY id').all().map((row) => row.key);
    throw HttpError.badRequest(`مفيش دور بالاسم "${roleKey}"`, { known_roles: known });
  }
  assertSingleGeneralSupervisor(role.key, null);

  const fullName = validate.text(payload.full_name, 'full_name', { max: 120 });
  const email = validate.email(payload.email);
  const phone = validate.text(payload.phone, 'phone', { max: 30, optional: true });
  const password = validate.text(payload.password, 'password', { min: 8, max: 200 });

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw HttpError.conflict('فيه حساب مسجل بالإيميل ده بالفعل');
  }

  const requiredProfile = PROFILE_FOR_SCOPE[role.scope];
  if (requiredProfile && !payload[requiredProfile]) {
    throw HttpError.badRequest(
      `الدور "${role.key}" نطاقه "${role.scope}"، فالطلب لازم يجيب معاه "${requiredProfile}"`,
      { required: requiredProfile }
    );
  }

  const inputs = readProfileInputs(payload);
  const passwordHash = await hashPassword(password);

  const run = db.transaction(() => {
    const info = insertUser.run(role.id, fullName, email, phone || null, passwordHash);
    const userId = Number(info.lastInsertRowid);
    if (requiredProfile) writeProfile(userId, requiredProfile, inputs[requiredProfile]);
    return userId;
  });

  const userId = run();
  audit.record(actor.userId, 'user.create', 'users', userId, { role: role.key, email });
  return getUser(actor, userId);
}

function updateUser(actor, userId, payload) {
  validate.body(payload);
  const row = db.prepare(`${userSelect} WHERE u.id = ?`).get(userId);
  if (!row) throw HttpError.notFound('مفيش حساب بالرقم ده');

  const updates = [];
  const params = [];
  let nextRole = null;
  let inputs = null;

  if (payload.full_name !== undefined) {
    updates.push('full_name = ?');
    params.push(validate.text(payload.full_name, 'full_name', { max: 120 }));
  }
  if (payload.email !== undefined) {
    const email = validate.email(payload.email);
    if (db.prepare('SELECT id FROM users WHERE email = ? AND id <> ?').get(email, userId)) {
      throw HttpError.conflict('فيه حساب مسجل بالإيميل ده بالفعل');
    }
    updates.push('email = ?');
    params.push(email);
  }
  if (payload.phone !== undefined) {
    updates.push('phone = ?');
    params.push(payload.phone === null ? null : validate.text(payload.phone, 'phone', { max: 30 }));
  }
  if (payload.role !== undefined) {
    const roleKey = validate.text(payload.role, 'role', { max: 40 }).toLowerCase();
    const role = db.prepare('SELECT * FROM roles WHERE key = ?').get(roleKey);
    if (!role) throw HttpError.badRequest(`مفيش دور بالاسم "${roleKey}"`);
    if (role.id !== row.role_id) {
      assertNotLastManager(row, 'تنقل الحساب لدور تاني');
      assertSingleGeneralSupervisor(role.key, userId);
      nextRole = role;
      updates.push('role_id = ?');
      params.push(role.id);
    }
  }

  if (!updates.length) throw HttpError.badRequest('مفيش حاجة اتعدلت');

  // A role change is only allowed when the new scope's profile comes with it,
  // otherwise the account would end up with no profile and a scope that matches
  // nothing it can reach.
  let requiredProfile = null;
  if (nextRole) {
    requiredProfile = PROFILE_FOR_SCOPE[nextRole.scope] || null;
    const alreadyHas = requiredProfile
      ? db.prepare(`SELECT 1 FROM ${PROFILE_TABLE[requiredProfile]} WHERE user_id = ?`).get(userId)
      : true;
    if (requiredProfile && !alreadyHas) {
      if (!payload[requiredProfile]) {
        throw HttpError.badRequest(
          `الدور الجديد "${nextRole.key}" محتاج بيانات "${requiredProfile}" مع التعديل`,
          { required: requiredProfile }
        );
      }
      inputs = readProfileInputs(payload);
    }
  }

  const oldProfile = PROFILE_FOR_SCOPE[row.role_scope] || null;
  const retired = [];

  const run = db.transaction(() => {
    updates.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params, userId);
    if (nextRole && requiredProfile && inputs) {
      writeProfile(userId, requiredProfile, inputs[requiredProfile]);
    }
    if (nextRole && oldProfile && oldProfile !== requiredProfile) {
      if (retireProfileIfUnused(userId, oldProfile)) retired.push(oldProfile);
    }
  });
  run();

  audit.record(actor.userId, 'user.update', 'users', userId, {
    fields: Object.keys(payload),
    role: nextRole ? nextRole.key : undefined,
    retired_profiles: retired.length ? retired : undefined
  });
  return getUser(actor, userId);
}

async function setPassword(actor, userId, payload) {
  validate.requireFields(payload, ['password']);
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(userId)) {
    throw HttpError.notFound('مفيش حساب بالرقم ده');
  }
  const password = validate.text(payload.password, 'password', { min: 8, max: 200 });
  const hash = await hashPassword(password);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(
    hash,
    userId
  );
  audit.record(actor.userId, 'user.password_reset', 'users', userId, null);
  return { id: userId, password_reset: true };
}

function setActive(actor, userId, active) {
  if (actor.userId === userId) throw HttpError.badRequest('مينفعش تغير حالة حسابك انت');
  const row = db.prepare(`${userSelect} WHERE u.id = ?`).get(userId);
  if (!row) throw HttpError.notFound('مفيش حساب بالرقم ده');
  if (!active) assertNotLastManager(row, 'تقفل الحساب');
  db.prepare("UPDATE users SET is_active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(
    active ? 1 : 0,
    userId
  );
  audit.record(actor.userId, active ? 'user.activate' : 'user.deactivate', 'users', userId, null);
  return { id: userId, is_active: active };
}

// What a floor supervisor follows: the classes the admin office assigns.
function setAssignments(actor, userId, payload) {
  const row = db.prepare(`${userSelect} WHERE u.id = ?`).get(userId);
  if (!row) throw HttpError.notFound('مفيش حساب بالرقم ده');
  if (row.role_scope !== 'assigned') {
    throw HttpError.badRequest('الإسناد بيتعمل لمشرف دور بس');
  }
  if (!Array.isArray(payload.class_ids)) {
    throw HttpError.badRequest('class_ids لازم تكون قائمة بأرقام الفصول');
  }
  const classIds = [...new Set(payload.class_ids.map((id) => validate.id(id, 'class_ids[]')))];
  for (const classId of classIds) {
    if (!db.prepare('SELECT 1 FROM classes WHERE id = ?').get(classId)) {
      throw HttpError.badRequest(`مفيش فصل بالرقم ${classId}`);
    }
  }

  const run = db.transaction(() => {
    db.prepare('DELETE FROM supervisor_assignments WHERE user_id = ?').run(userId);
    const insert = db.prepare('INSERT OR IGNORE INTO supervisor_assignments (user_id, class_id) VALUES (?, ?)');
    for (const classId of classIds) insert.run(userId, classId);
  });
  run();

  audit.record(actor.userId, 'user.assign_classes', 'users', userId, { class_ids: classIds });
  return getUser(actor, userId);
}

async function changeOwnPassword(actor, payload) {
  validate.requireFields(payload, ['current_password', 'new_password']);
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(actor.userId);
  if (!(await verifyPassword(String(payload.current_password), row.password_hash))) {
    throw HttpError.unauthorized('كلمة المرور الحالية غلط');
  }
  const next = validate.text(payload.new_password, 'new_password', { min: 8, max: 200 });
  const hash = await hashPassword(next);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(
    hash,
    actor.userId
  );
  audit.record(actor.userId, 'user.password_change', 'users', actor.userId, null);
  return { password_changed: true };
}

module.exports = {
  publicUser,
  getUser,
  listUsers,
  createUser,
  updateUser,
  setPassword,
  setActive,
  setAssignments,
  changeOwnPassword
};
