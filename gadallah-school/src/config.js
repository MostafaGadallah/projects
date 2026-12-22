'use strict';

const path = require('node:path');

require('dotenv').config();

const nodeEnv = process.env.NODE_ENV || 'development';

const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT || 4000),
  databaseFile: process.env.DATABASE_FILE || path.join(__dirname, '..', 'data', 'school.db'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  attendanceGraceMinutes: Number(process.env.ATTENDANCE_GRACE_MINUTES || 15),
  seedDefaultPassword: process.env.SEED_DEFAULT_PASSWORD || 'Passw0rd!'
};

if (!config.jwtSecret) {
  if (config.isProduction) {
    throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  }
  config.jwtSecret = 'dev-only-insecure-secret-change-me';
  console.warn('[config] JWT_SECRET is empty, using an insecure development default.');
}

module.exports = config;
