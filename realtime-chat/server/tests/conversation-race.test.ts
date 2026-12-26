import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

// "Message this person" is a check-then-create. Two people doing it at the same
// moment used to get two threads, with their messages split between them.

let tokenA = '';
let tokenB = '';
let userIdA = '';
let userIdB = '';

const register = async (name: string, email: string) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  return {
    token: (res.body.data?.token ?? res.body.token) as string,
    id: ((res.body.data?.user ?? res.body.user) as { id: string }).id,
  };
};

const openChat = (token: string, recipientUserId: string) =>
  request(app).post('/api/conversations').set('Authorization', `Bearer ${token}`).send({ recipientUserId });

beforeAll(async () => {
  const a = await register('Race One', 'race-one@example.com');
  const b = await register('Race Two', 'race-two@example.com');
  tokenA = a.token;
  tokenB = b.token;
  userIdA = a.id;
  userIdB = b.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('opening a one-to-one conversation', () => {
  it('gives two people who tap at the same moment a single thread', async () => {
    const attempts = await Promise.all([
      openChat(tokenA, userIdB),
      openChat(tokenA, userIdB),
      openChat(tokenB, userIdA),
      openChat(tokenB, userIdA),
      openChat(tokenA, userIdB),
    ]);

    for (const res of attempts) {
      expect(res.status).toBe(201);
    }

    const ids = new Set(attempts.map((res) => (res.body.data?.id ?? res.body.id) as string));
    expect(ids.size).toBe(1);

    const threads = await prisma.conversation.findMany({
      where: { members: { some: { userId: userIdA } } },
      include: { members: true },
    });
    const betweenThePair = threads.filter((t) => t.members.some((m) => m.userId === userIdB));
    expect(betweenThePair).toHaveLength(1);
  });

  it('reuses that thread on the next open, from either side', async () => {
    const first = await openChat(tokenA, userIdB);
    const second = await openChat(tokenB, userIdA);
    expect((first.body.data?.id ?? first.body.id)).toBe(second.body.data?.id ?? second.body.id);
  });
});
