import path from 'path';
import dotenv from 'dotenv';

// Runs before any test module, so the Prisma client connects to test.db.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });
