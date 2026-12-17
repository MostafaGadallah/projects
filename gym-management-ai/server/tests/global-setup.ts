import { execSync } from 'child_process';
import path from 'path';

/**
 * The integration tests need real tables. This pushes the schema into the test
 * database once per run, so `npm test` works on a fresh clone without anyone
 * having to remember a setup step, and the development database is never used.
 */
export default function setup(): void {
  execSync('npx --no-install prisma db push --skip-generate --force-reset', {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'pipe',
  });
}
