/**
 * Builds prisma/test.db from the schema before the suite runs, so `npm test`
 * works on a fresh clone with no manual setup. The suite wipes every table, so
 * this always starts from a clean database and never touches dev.db.
 */
import dotenv from 'dotenv';
import path from 'path';
import { execSync } from 'child_process';

dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });

const url = process.env.DATABASE_URL ?? '';
if (!url.includes('test.db')) {
  throw new Error(`Refusing to prepare the test database: DATABASE_URL is "${url || '(unset)'}".`);
}

execSync('npx prisma db push --skip-generate --force-reset', {
  cwd: path.resolve(__dirname, '..'),
  env: { ...process.env, DATABASE_URL: url },
  stdio: 'inherit',
});
