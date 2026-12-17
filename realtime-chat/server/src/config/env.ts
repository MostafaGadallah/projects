import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// A missing .env must not stop `npm install && npm run dev`: development falls
// back to a local SQLite file and a dev-only secret, and production refuses to
// start without real values.
const isProduction = process.env.NODE_ENV === 'production';

const envSchema = z.object({
  PORT: z.string().default('5112').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Defaults to a local SQLite file: no database server to install.
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  JWT_SECRET: isProduction
    ? z.string().min(8, 'JWT_SECRET must be at least 8 characters')
    : z.string().min(8).default('dev-only-jwt-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('*'),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment variables:', result.error.format());
    throw new Error('Invalid environment variables configuration');
  }
  return result.data;
};

export const env = parseEnv();

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
