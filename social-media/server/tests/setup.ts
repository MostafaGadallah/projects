import { beforeAll, afterAll } from 'vitest';
import { prisma } from '../src/config/db';

process.env.NODE_ENV = 'test';

// Refuse to run against anything but the test database: cleanDatabase() wipes
// every table, so pointing this at a development database would empty it.
const databaseUrl = process.env.DATABASE_URL ?? '';
if (!databaseUrl.includes('test.db')) {
  throw new Error(
    `Refusing to run the suite against DATABASE_URL="${databaseUrl}". It must be the test database from .env.test.`
  );
}

export const cleanDatabase = async () => {
  try {
    await prisma.notification.deleteMany();
    await prisma.comment.deleteMany();
    await prisma.like.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();
  } catch (error) {
    // Ignore errors during clean if DB is not connected during static checks
  }
};

beforeAll(async () => {
  await cleanDatabase();
});

afterAll(async () => {
  await cleanDatabase();
  await prisma.$disconnect();
});
