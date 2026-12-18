import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  PORT: process.env.PORT || '5103',
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
  JWT_SECRET: process.env.JWT_SECRET || 'fallback-secret-for-development-only-2026',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3103',
  DEFAULT_RATE_LIMIT_REQUESTS: Number(process.env.DEFAULT_RATE_LIMIT_REQUESTS || 100),
  DEFAULT_RATE_LIMIT_WINDOW_SECONDS: Number(process.env.DEFAULT_RATE_LIMIT_WINDOW_SECONDS || 60),
};

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
