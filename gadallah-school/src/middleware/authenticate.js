'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const { verifyAccessToken } = require('../utils/tokens');

// One query gives the account, its role, that role's scope and the profile row
// that belongs to it. Permissions are read from the database on every request,
// so changing a role's permissions takes effect on the next call instead of
// waiting for tokens to expire.
const findAccount = db.prepare(`
  SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
         r.id AS role_id, r.key AS role_key, r.name AS role_name, r.scope AS role_scope,
         s.id AS student_id, t.id AS teacher_id, p.id AS parent_id
  FROM users u
  JOIN roles r ON r.id = u.role_id
  LEFT JOIN students s ON s.user_id = u.id
  LEFT JOIN teachers t ON t.user_id = u.id
  LEFT JOIN parents p ON p.user_id = u.id
  WHERE u.id = ?
`);

const findPermissions = db.prepare(`
  SELECT p.key
  FROM role_permissions rp
  JOIN permissions p ON p.id = rp.permission_id
  WHERE rp.role_id = ?
`);

function buildActor(row) {
  const permissions = new Set(findPermissions.all(row.role_id).map((entry) => entry.key));

  return {
    userId: row.id,
    fullName: row.full_name,
    email: row.email,
    roleId: row.role_id,
    roleKey: row.role_key,
    roleName: row.role_name,
    scope: row.role_scope,
    studentId: row.student_id,
    teacherId: row.teacher_id,
    parentId: row.parent_id,
    permissions,
    can(permission) {
      return permissions.has('*') || permissions.has(permission);
    },
    canAny(...keys) {
      return keys.some((key) => this.can(key));
    }
  };
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return next(HttpError.unauthorized('Missing bearer token'));

  let payload;
  try {
    payload = verifyAccessToken(match[1]);
  } catch {
    return next(HttpError.unauthorized('Invalid or expired token'));
  }

  const row = findAccount.get(Number(payload.sub));
  if (!row) return next(HttpError.unauthorized('This account no longer exists'));
  if (!row.is_active) return next(HttpError.forbidden('This account has been disabled'));

  req.actor = buildActor(row);
  req.user = { id: row.id, role: row.role_key, full_name: row.full_name, email: row.email };
  return next();
}

module.exports = { authenticate, buildActor };
