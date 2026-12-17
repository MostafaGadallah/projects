import path from 'path';
import dotenv from 'dotenv';

// Loaded before any test module, so src/config/env.ts sees the test database.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });
