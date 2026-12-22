'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const { hashPassword, verifyPassword } = require('../utils/password');
const audit = require('../utils/audit');

// Which profile row a role needs, based on its scope rather than its name, so a
// role added later works as soon as it picks a scope.
const PROFILE_FOR_SCOPE = { self: 'student', classes: 'teacher', children: 'parent' };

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

  return { user: publicUser(row), profile: null };
}

function getUser(actor, userId) {
  const row = db.prepare(`${userSelect} WHERE u.id = ?`).get(userId);
  if (!row) throw HttpError.notFound('No user with that id');
  if (actor.userId !== row.id && !actor.can('users.manage')) {
    throw HttpError.forbidden('You can only read your own account');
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

function assertSeatAvailable(klass) {
  const taken = db
    .prepare("SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ? AND status = 'active'")
    .get(klass.id).n;
  if (taken >= klass.capacity) {
    throw HttpError.conflict('That class is full', { class_id: klass.id, capacity: klass.capacity });
  }
}

async function createUser(actor, payload) {
  validate.body(payload);
  const roleKey = validate.text(payload.role, 'role', { max: 40 }).toLowerCase();
  const role = db.prepare('SELECT * FROM roles WHERE key = ?').get(roleKey);
  if (!role) {
    const known = db.prepare('SELECT key FROM roles ORDER BY id').all().map((row) => row.key);
    throw HttpError.badRequest(`Unknown role "${roleKey}"`, { known_roles: known });
  }

  const fullName = validate.text(payload.full_name, 'full_name', { max: 120 });
  const email = validate.email(payload.email);
  const phone = validate.text(payload.phone, 'phone', { max: 30, optional: true });
  const password = validate.text(payload.password, 'password', { min: 8, max: 200 });

  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw HttpError.conflict('An account with that email already exists');
  }

  const requiredProfile = PROFILE_FOR_SCOPE[role.scope];
  if (requiredProfile && !payload[requiredProfile]) {
    throw HttpError.badRequest(
      `The "${role.key}" role has scope "${role.scope}", so the request needs a "${requiredProfile}" object`,
      { required: requiredProfile }
    );
  }

  let studentInput = null;
  let teacherInput = null;
  let parentInput = null;

  if (payload.student) {
    studentInput = validate.body(payload.student);
    studentInput.student_code = validate.text(studentInput.student_code, 'student.student_code', { max: 30 });
    studentInput.date_of_birth = validate.dateOnly(studentInput.date_of_birth, 'student.date_of_birth');
    studentInput.grade_level = validate.integer(studentInput.grade_level, 'student.grade_level', { min: 1, max: 12 });
    if (studentInput.class_id !== undefined && studentInput.class_id !== null) {
      studentInput.class_id = validate.id(studentInput.class_id, 'student.class_id');
    }
  }

  if (payload.teacher) {
    teacherInput = validate.body(payload.teacher);
    teacherInput.employee_code = validate.text(teacherInput.employee_code, 'teacher.employee_code', { max: 30 });
    teacherInput.specialization = validate.text(teacherInput.specialization, 'teacher.specialization', {
      max: 120,
      optional: true
    });
    teacherInput.hired_on = teacherInput.hired_on ? validate.dateOnly(teacherInput.hired_on, 'teacher.hired_on') : null;
  }

  if (payload.parent) {
    parentInput = validate.body(payload.parent);
    parentInput.occupation = validate.text(parentInput.occupation, 'parent.occupation', { max: 120, optional: true });
    parentInput.children = parentInput.children || [];
    if (!Array.isArray(parentInput.children)) {
      throw HttpError.badRequest('parent.children must be an array of { student_id } objects');
    }
    parentInput.children = parentInput.children.map((child) => ({
      student_id: validate.id(child.student_id, 'parent.children[].student_id'),
      relationship: validate.text(child.relationship || 'guardian', 'parent.children[].relationship', { max: 40 }),
      is_primary_contact: child.is_primary_contact
        ? validate.bool(child.is_primary_contact, 'is_primary_contact')
        : false
    }));
  }

  const passwordHash = await hashPassword(password);

  const run = db.transaction(() => {
    const info = insertUser.run(role.id, fullName, email, phone || null, passwordHash);
    const userId = Number(info.lastInsertRowid);

    if (studentInput) {
      insertStudent.run(userId, studentInput.student_code, studentInput.date_of_birth, studentInput.grade_level);
      if (studentInput.class_id) {
        const klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(studentInput.class_id);
        if (!klass) throw HttpError.badRequest('student.class_id does not match a class');
        assertSeatAvailable(klass);
        const studentId = db.prepare('SELECT id FROM students WHERE user_id = ?').get(userId).id;
        insertEnrollment.run(studentId, klass.id, klass.academic_year_id, today());
      }
    }

    if (teacherInput) {
      insertTeacher.run(userId, teacherInput.employee_code, teacherInput.specialization || null, teacherInput.hired_on);
    }

    if (parentInput) {
      const parentInfo = insertParent.run(userId, parentInput.occupation || null);
      const parentId = Number(parentInfo.lastInsertRowid);
      for (const child of parentInput.children) {
        if (!db.prepare('SELECT 1 FROM students WHERE id = ?').get(child.student_id)) {
          throw HttpError.badRequest(`No student with id ${child.student_id}`);
        }
        linkChild.run(parentId, child.student_id, child.relationship, child.is_primary_contact ? 1 : 0);
      }
    }

    return userId;
  });

  const userId = run();
  audit.record(actor.userId, 'user.create', 'users', userId, { role: role.key, email });
  return getUser(actor, userId);
}

function updateUser(actor, userId, payload) {
  validate.body(payload);
  const row = db.prepare(`${userSelect} WHERE u.id = ?`).get(userId);
  if (!row) throw HttpError.notFound('No user with that id');

  const updates = [];
  const params = [];

  if (payload.full_name !== undefined) {
    updates.push('full_name = ?');
    params.push(validate.text(payload.full_name, 'full_name', { max: 120 }));
  }
  if (payload.email !== undefined) {
    const email = validate.email(payload.email);
    if (db.prepare('SELECT id FROM users WHERE email = ? AND id <> ?').get(email, userId)) {
      throw HttpError.conflict('An account with that email already exists');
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
    if (!role) throw HttpError.badRequest(`Unknown role "${roleKey}"`);
    updates.push('role_id = ?');
    params.push(role.id);
  }

  if (!updates.length) throw HttpError.badRequest('Nothing to update');

  updates.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
  db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params, userId);
  audit.record(actor.userId, 'user.update', 'users', userId, { fields: Object.keys(payload) });
  return getUser(actor, userId);
}

async function setPassword(actor, userId, payload) {
  validate.requireFields(payload, ['password']);
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(userId)) {
    throw HttpError.notFound('No user with that id');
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
  if (actor.userId === userId) throw HttpError.badRequest('You cannot change your own account status');
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(userId)) {
    throw HttpError.notFound('No user with that id');
  }
  db.prepare("UPDATE users SET is_active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(
    active ? 1 : 0,
    userId
  );
  audit.record(actor.userId, active ? 'user.activate' : 'user.deactivate', 'users', userId, null);
  return { id: userId, is_active: active };
}

async function changeOwnPassword(actor, payload) {
  validate.requireFields(payload, ['current_password', 'new_password']);
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(actor.userId);
  if (!(await verifyPassword(String(payload.current_password), row.password_hash))) {
    throw HttpError.unauthorized('Current password is incorrect');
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
  changeOwnPassword
};
