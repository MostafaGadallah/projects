'use strict';

const HttpError = require('../utils/http-error');

// Permission gate. Route files name permissions, never roles: adding a role is
// a row in `roles` plus its `role_permissions`, and every route keeps working.
function requirePermission(...keys) {
  return function permissionGate(req, res, next) {
    if (!req.actor) return next(HttpError.unauthorized());
    if (!keys.some((key) => req.actor.can(key))) {
      return next(HttpError.forbidden(`This action needs the "${keys.join('" or "')}" permission`));
    }
    return next();
  };
}

module.exports = { requirePermission };
