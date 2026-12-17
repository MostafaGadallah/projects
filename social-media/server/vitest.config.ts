import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/load-test-env.ts'],
    globalSetup: ['tests/global-setup.ts'],
    // The files share one SQLite database, so they run one at a time.
    fileParallelism: false,
    testTimeout: 20000,
  },
});
