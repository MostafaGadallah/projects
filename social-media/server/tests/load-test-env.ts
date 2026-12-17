import path from 'path';
import dotenv from 'dotenv';

// Loaded before any test module, so src/config/env.ts already sees the test
// database when it reads the environment.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });
