import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5114').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('*'),
  // Defaults to a local SQLite file: no database server to install.
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment variables:', result.error.format());
    throw new Error('Invalid environment variables');
  }
  return result.data;
};

export const env = parseEnv();

// Prisma reads DATABASE_URL straight from the process, so the resolved value
// (development fallback included) has to be visible there too, not just on the
// exported object.
process.env.DATABASE_URL = env.DATABASE_URL;
