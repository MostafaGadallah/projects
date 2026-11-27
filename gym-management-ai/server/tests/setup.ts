/**
 * Vitest global test setup.
 * Runs before all test files.
 */

// Set test environment variables
process.env['NODE_ENV'] = 'test';
process.env['PORT'] = '3001';
process.env['DATABASE_URL'] = 'postgresql://postgres:postgres@localhost:5432/gym_management_test?schema=public';
process.env['REDIS_URL'] = 'redis://localhost:6379';
process.env['JWT_ACCESS_SECRET'] = 'test-access-secret-minimum-16-chars';
process.env['JWT_REFRESH_SECRET'] = 'test-refresh-secret-minimum-16-chars';
process.env['JWT_ACCESS_EXPIRY'] = '15m';
process.env['JWT_REFRESH_EXPIRY'] = '7d';
process.env['CORS_ORIGIN'] = 'http://localhost:5173';
process.env['AI_PROVIDER'] = 'mock';
process.env['PAYMENT_PROVIDER'] = 'mock';
process.env['STORAGE_PROVIDER'] = 'local';
process.env['LOG_LEVEL'] = 'silent';
