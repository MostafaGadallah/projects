import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment variables from .env file if available
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const positiveInt = (fallback: number) =>
  z
    .string()
    .optional()
    .transform((value) => (value === undefined || value === '' ? fallback : Number(value)))
    .pipe(z.number().int().positive());

const envSchema = z.object({
  PORT: z.string().default('5102').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().default('http://localhost:3102'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL: z.string().optional().default('gemini-3.6-flash'),
  // How long one model call may take before the request is given up on.
  AI_TIMEOUT_MS: positiveInt(30_000),
  // The model input cap: a long resume is cut to this many characters before
  // it is sent, so a 5 MB upload cannot turn into an unbounded prompt.
  AI_MAX_RESUME_CHARS: positiveInt(40_000),
  // Analysis requests allowed per caller per window.
  RATE_LIMIT_WINDOW_MS: positiveInt(15 * 60 * 1000),
  RATE_LIMIT_MAX: positiveInt(10),
  // Number of proxies in front of the app. 0 (the default) means the app reads
  // the socket address, so a client cannot claim an address with a header.
  TRUST_PROXY: z
    .string()
    .optional()
    .default('0')
    .transform((value) => Number(value))
    .pipe(z.number().int().min(0)),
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
