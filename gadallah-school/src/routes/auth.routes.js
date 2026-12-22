'use strict';

const express = require('express');
const db = require('../db/connection');
const config = require('../config');
const HttpError = require('../utils/http-error');
const validate = require('../utils/validate');
const asyncHandler = require('../utils/async-handler');
const { verifyPassword } = require('../utils/password');
const { signAccessToken } = require('../utils/tokens');
const { authenticate } = require('../middleware/authenticate');
const throttle = require('../utils/login-throttle');
const users = require('../services/users');

const router = express.Router();

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    validate.requireFields(req.body, ['email', 'password']);
    const email = validate.email(req.body.email);
    const password = validate.text(req.body.password, 'password', { max: 200 });
    const ip = req.ip;

    if (throttle.isBlocked(email, ip)) {
      throw new HttpError(429, 'Too many failed sign-in attempts. Try again in 15 minutes.');
    }

    const row = db
      .prepare(
        `SELECT u.*, r.key AS role, r.name AS role_name FROM users u
         JOIN roles r ON r.id = u.role_id WHERE u.email = ?`
      )
      .get(email);

    const passwordOk = row ? await verifyPassword(password, row.password_hash) : false;
    if (!row || !passwordOk) {
      throttle.recordFailure(email, ip);
      throw HttpError.unauthorized('Wrong email or password');
    }
    if (!row.is_active) throw HttpError.forbidden('This account has been disabled');

    throttle.reset(email, ip);

    res.json({
      data: {
        token: signAccessToken({ id: row.id, role: row.role }),
        token_type: 'Bearer',
        expires_in: config.jwtExpiresIn,
        user: {
          id: row.id,
          role: row.role,
          role_name: row.role_name,
          full_name: row.full_name,
          email: row.email
        }
      }
    });
  })
);

// The app asks who it is talking to at start-up: the profile, plus the role,
// scope and permissions the server will actually enforce, so the interface can
// hide what this account may not do instead of guessing from a role name.
router.get('/me', authenticate, (req, res) => {
  const profile = users.getUser(req.actor, req.actor.userId);
  res.json({
    data: {
      ...profile,
      access: {
        role: req.actor.roleKey,
        role_name: req.actor.roleName,
        scope: req.actor.scope,
        permissions: [...req.actor.permissions].sort()
      }
    }
  });
});

router.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ data: await users.changeOwnPassword(req.actor, req.body) });
  })
);

module.exports = router;
