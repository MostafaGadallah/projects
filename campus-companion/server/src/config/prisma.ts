import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

// Same rule as the rest of the repo: development runs on a local SQLite file
// with no .env and no database server, production must point at its own.
if (!process.env.DATABASE_URL) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATABASE_URL is required in production');
  }
  process.env.DATABASE_URL = 'file:./dev.db';
}

export const prisma = new PrismaClient();
export default prisma;
