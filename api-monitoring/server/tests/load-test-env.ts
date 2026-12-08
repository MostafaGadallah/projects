import path from 'path';
import dotenv from 'dotenv';

// Loaded as the first import of the test file so DATABASE_URL is already the
// test database before src/config/env.ts reads the environment.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });
