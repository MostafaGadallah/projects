// Integration tests run against their own SQLite file, so a test run never
// deletes the catalogue or the accounts created by `npm run setup`.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-only-jwt-secret';
process.env.CLIENT_URL = 'http://localhost:5173';
