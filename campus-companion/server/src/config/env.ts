import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

// A missing .env must not stop `npm install && npm run dev`: development falls
// back to a dev-only secret, and production refuses to start without one.
if (!process.env.JWT_SECRET && nodeEnv === 'production') {
  throw new Error('JWT_SECRET is required in production');
}

export const config = {
  port: parseInt(process.env.PORT || '5105', 10),
  nodeEnv,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_key_campus_companion',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  isDevelopment: nodeEnv === 'development',
  isTest: nodeEnv === 'test',
};
