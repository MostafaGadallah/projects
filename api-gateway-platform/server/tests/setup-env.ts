// Integration tests run against their own SQLite file so that a test run
// never deletes the users and demo data created by `npm run seed`.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-only-jwt-secret';
