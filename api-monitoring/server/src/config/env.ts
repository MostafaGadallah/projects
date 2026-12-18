import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config();

const envSchema = z.object({
  PORT: z
    .string()
    .default('5104')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().positive().max(65535)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  // Defaults to a local SQLite file so `npm install && npm run db:setup && npm run dev`
  // works with no database server to install. Set it to a postgres:// URL to move.
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  // The dashboard's own dev origin (3104 under `npm run dev:all`).
  CLIENT_URL: z.string().default('http://localhost:3104'),
  MONITOR_REQUEST_TIMEOUT_MS: z
    .string()
    .default('10000')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().positive('MONITOR_REQUEST_TIMEOUT_MS must be positive')),
  MONITOR_RETRY_COUNT: z
    .string()
    .default('1')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().min(0, 'MONITOR_RETRY_COUNT cannot be negative').max(5, 'Max 5 retries allowed')),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Invalid environment variables:');
    result.error.issues.forEach((issue) => {
      console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
    });
    process.exit(1);
  }

  return result.data;
};

export const env = parseEnv();

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
