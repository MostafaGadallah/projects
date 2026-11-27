import { beforeAll, afterAll } from 'vitest';
import { prisma } from '../src/config/db';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-min-32-chars-long-12345';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/social_media_db?schema=public';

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
