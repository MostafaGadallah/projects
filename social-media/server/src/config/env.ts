import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

// A missing .env must not stop `npm install && npm run dev`: development falls
// back to a local SQLite file and a dev-only secret, and production refuses to
// start without real values.
const isProduction = process.env.NODE_ENV === 'production';

const envSchema = z.object({
  PORT: z.string().default('5113').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: isProduction
    ? z.string().min(1, 'DATABASE_URL is required in production')
    : z.string().min(1).default('file:./dev.db'),
  JWT_SECRET: isProduction
    ? z.string().min(16, 'JWT_SECRET must be at least 16 characters long')
    : z.string().min(16).default('dev-only-jwt-secret-change-me'),
  CLIENT_URL: z.string().default('http://localhost:3113'),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error('Invalid environment variables:', _env.error.format());
  throw new Error('Invalid environment configuration');
}

export const env = _env.data;

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
