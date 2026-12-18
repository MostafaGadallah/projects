import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const numberFromEnv = (fallback: number) =>
  z
    .string()
    .optional()
    .transform((value) => (value === undefined || value === '' ? fallback : Number(value)))
    .pipe(z.number().int().positive());

const envSchema = z.object({
  PORT: z.string().default('5114').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('*'),
  // Defaults to a local SQLite file: no database server to install.
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  // Development falls back to a dev-only secret; production refuses to start.
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  // Link creation and sign-in limits, per window, per caller.
  RATE_LIMIT_WINDOW_MS: numberFromEnv(60_000),
  RATE_LIMIT_MAX: numberFromEnv(30),
  AUTH_RATE_LIMIT_MAX: numberFromEnv(10),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment variables:', result.error.format());
    throw new Error('Invalid environment variables');
  }
  return result.data;
};

const parsed = parseEnv();

if (parsed.NODE_ENV === 'production' && !parsed.JWT_SECRET) {
  throw new Error('JWT_SECRET is required in production');
}

export const env = {
  ...parsed,
  JWT_SECRET: parsed.JWT_SECRET ?? 'dev_secret_key_url_shortener_change_in_prod',
};

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
