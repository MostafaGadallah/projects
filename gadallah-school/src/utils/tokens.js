'use strict';

const jwt = require('jsonwebtoken');

const config = require('../config');

const ISSUER = 'gadallah-school';

function signAccessToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    issuer: ISSUER,
    expiresIn: config.jwtExpiresIn
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret, { issuer: ISSUER });
}

module.exports = { signAccessToken, verifyAccessToken };
