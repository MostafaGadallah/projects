import { execSync } from 'child_process';
import path from 'path';

/**
 * Creates a fresh prisma/test.db for every run. The development database is
 * never opened: the suite only ever sees the file named in .env.test.
 */
export default async function globalSetup() {
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
