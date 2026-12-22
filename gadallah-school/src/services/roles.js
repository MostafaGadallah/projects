'use strict';

const db = require('../db/connection');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const audit = require('../utils/audit');

const SCOPES = ['all', 'classes', 'self', 'children'];

const permissionsForRole = db.prepare(`
  SELECT p.key FROM role_permissions rp
  JOIN permissions p ON p.id = rp.permission_id
  WHERE rp.role_id = ? ORDER BY p.key
`);

function decorate(role) {
  return {
    id: role.id,
    key: role.key,
    name: role.name,
    description: role.description,
    scope: role.scope,
    is_system: Boolean(role.is_system),
    user_count: role.user_count,
    permissions: permissionsForRole.all(role.id).map((row) => row.key)
  };
}

function listRoles() {
  return db
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
       FROM roles r ORDER BY r.is_system DESC, r.id`
    )
    .all()
    .map(decorate);
}

function listPermissions() {
  return db.prepare('SELECT id, key, description FROM permissions ORDER BY key').all();
}

function getRole(id) {
  const role = db
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count FROM roles r WHERE r.id = ?`
    )
    .get(id);
  if (!role) throw HttpError.notFound('No role with that id');
  return decorate(role);
}

// Adding a role is this function, not a code change: pick a scope and the
// permissions the new role should hold.
function createRole(actor, payload) {
  validate.requireFields(payload, ['key', 'name']);
  const key = validate.text(payload.key, 'key', { max: 40 }).toLowerCase();
  if (!/^[a-z][a-z0-9_-]*$/.test(key)) {
    throw HttpError.badRequest('key must be lowercase letters, digits, dashes or underscores');
  }
  const name = validate.text(payload.name, 'name', { max: 60 });
  const description = validate.text(payload.description, 'description', { max: 300, optional: true });
  const scope = payload.scope ? validate.oneOf(payload.scope, SCOPES, 'scope') : 'self';

  if (db.prepare('SELECT 1 FROM roles WHERE key = ?').get(key)) {
    throw HttpError.conflict(`A role with key "${key}" already exists`);
  }

  const permissionKeys = payload.permissions === undefined ? [] : payload.permissions;
  if (!Array.isArray(permissionKeys)) throw HttpError.badRequest('permissions must be an array of permission keys');
  const permissionIds = permissionKeys.map((permissionKey) => {
    const row = db.prepare('SELECT id FROM permissions WHERE key = ?').get(String(permissionKey));
    if (!row) throw HttpError.badRequest(`Unknown permission "${permissionKey}"`);
    return row.id;
  });

  const run = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO roles (key, name, description, scope, is_system) VALUES (?, ?, ?, ?, 0)')
      .run(key, name, description || null, scope);
    const roleId = Number(info.lastInsertRowid);
    const grant = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
    for (const permissionId of permissionIds) grant.run(roleId, permissionId);
    return roleId;
  });

  const roleId = run();
  audit.record(actor.userId, 'role.create', 'roles', roleId, { key, scope });
  return getRole(roleId);
}

function setRolePermissions(actor, roleId, payload) {
  const role = db.prepare('SELECT * FROM roles WHERE id = ?').get(roleId);
  if (!role) throw HttpError.notFound('No role with that id');
  if (!Array.isArray(payload.permissions)) {
    throw HttpError.badRequest('permissions must be an array of permission keys');
  }

  const current = permissionsForRole.all(roleId).map((row) => row.key);
  if (current.includes('*') && !payload.permissions.includes('*')) {
    throw HttpError.badRequest('The wildcard permission cannot be removed from a role that holds it');
  }

  const permissionIds = payload.permissions.map((permissionKey) => {
    const row = db.prepare('SELECT id FROM permissions WHERE key = ?').get(String(permissionKey));
    if (!row) throw HttpError.badRequest(`Unknown permission "${permissionKey}"`);
    return row.id;
  });

  const run = db.transaction(() => {
    db.prepare('DELETE FROM role_permissions WHERE role_id = ?').run(roleId);
    const grant = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
    for (const permissionId of permissionIds) grant.run(roleId, permissionId);
  });
  run();

  audit.record(actor.userId, 'role.set_permissions', 'roles', roleId, { permissions: payload.permissions });
  return getRole(roleId);
}

module.exports = { SCOPES, listRoles, listPermissions, getRole, createRole, setRolePermissions };
