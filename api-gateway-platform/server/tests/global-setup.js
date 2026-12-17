// Creates a clean test database before the suite runs.
const { execSync } = require('child_process');
const path = require('path');

module.exports = async () => {
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
};
