import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const env = {
  PORT: parseInt(process.env.PORT || '5108', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL:
    process.env.DATABASE_URL ||
    (process.env.NODE_ENV === 'production' ? '' : 'file:./dev.db'),
  JWT_SECRET: process.env.JWT_SECRET || 'super-secret-default-jwt-key-min-32-chars',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
