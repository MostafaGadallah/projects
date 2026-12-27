/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/setup-env.ts'],
  globalSetup: '<rootDir>/tests/global-setup.js',
  testMatch: ['**/*.test.ts'],
  // The server source uses NodeNext imports (./app.js); strip the extension
  // so the CommonJS test transform can resolve the TypeScript files.
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: '<rootDir>/tests/tsconfig.json' }],
  },
  testTimeout: 30000,
  // No forceExit: the suite closes its servers itself, and a forced exit
  // would hide the day it stops doing that.
};
