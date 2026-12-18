import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isProdEnv = process.env.NODE_ENV === 'production';

const envSchema = z.object({
  // Environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5109),

  // Database
  // SQLite by default: no database server to install or run.
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),

  // Redis
  // Optional. When it is unset the app runs without Redis and the health
  // check reports it as not_configured instead of failing.
  // Empty means "no Redis": .env.example ships REDIS_URL= blank, so an empty
  // string has to be treated as unset rather than as an invalid URL.
  REDIS_URL: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().url().startsWith('redis://').optional()
  ),

  // JWT
  JWT_ACCESS_SECRET: isProdEnv
    ? z.string().min(16)
    : z.string().min(16).default('dev-only-access-secret-change-me'),
  JWT_REFRESH_SECRET: isProdEnv
    ? z.string().min(16)
    : z.string().min(16).default('dev-only-refresh-secret-change-me'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // CORS
  CORS_ORIGIN: z.string().url().default('http://localhost:3109'),

  // AI Provider
  AI_PROVIDER: z.enum(['openai', 'anthropic', 'mock']).default('mock'),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),

  // Payment Provider
  PAYMENT_PROVIDER: z.enum(['stripe', 'paymob', 'mock']).default('mock'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // Storage Provider
  STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
  STORAGE_LOCAL_PATH: z.string().default('./uploads'),
  AWS_S3_BUCKET: z.string().optional(),
  AWS_S3_REGION: z.string().optional(),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),

  // The gym's own timezone, used for "today" in check-ins and the dashboard.
  GYM_TIMEZONE: z.string().default('Africa/Cairo'),

  // Logging
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

let _env: Env | undefined;

/**
 * Validates and returns the environment configuration.
 * Caches the result after first call.
 * Throws a descriptive error if validation fails.
 */
export function getEnv(): Env {
  if (_env) return _env;

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(
      `❌ Invalid environment configuration:\n${formatted}\n\nPlease check your .env file against .env.example.`
    );
  }

  _env = result.data;
  return _env;
}

/**
 * Returns true if the current environment is production.
 */
export function isProduction(): boolean {
  return getEnv().NODE_ENV === 'production';
}

/**
 * Returns true if the current environment is test.
 */
export function isTest(): boolean {
  return getEnv().NODE_ENV === 'test';
}

/**
 * Returns true if the current environment is development.
 */
export function isDevelopment(): boolean {
  return getEnv().NODE_ENV === 'development';
}
