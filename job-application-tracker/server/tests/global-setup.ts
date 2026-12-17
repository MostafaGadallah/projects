import { execSync } from 'child_process';
import path from 'path';

/** Rebuilds prisma/test.db for the run; the development database is untouched. */
export default async function globalSetup() {
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
