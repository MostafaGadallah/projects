import { execSync } from 'child_process';
import path from 'path';

/** Builds a fresh prisma/test.db; the development database is never opened. */
export default async function globalSetup() {
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
