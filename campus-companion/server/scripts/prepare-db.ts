import dotenv from 'dotenv';
import { execSync } from 'child_process';

// `npm install && npm run dev` has to work on a fresh clone with no .env, so
// development falls back to a local SQLite file. Production still needs a real
// DATABASE_URL, and the check happens before anything touches the schema.
dotenv.config();

if (!process.env.DATABASE_URL) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL is required in production');
  }
  process.env.DATABASE_URL = 'file:./dev.db';
}

execSync('npx --no-install prisma db push --skip-generate', {
  env: process.env,
  stdio: 'inherit',
});
