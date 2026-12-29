import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

let tokenA = '';
let tokenB = '';
let tokenC = '';
let userIdA = '';
let userIdB = '';
let userIdC = '';
let conversationId = '';

afterAll(async () => {
  await prisma.$disconnect();
});

const register = (name: string, email: string) =>
  request(app).post('/api/auth/register').send({ name, email, password: 'secret123' });

describe('health', () => {
  it('answers on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });
});

describe('authentication', () => {
  it('registers three users with tokens', async () => {
    const a = await register('Nour Hassan', 'nour@example.com');
    expect(a.status).toBe(201);
    tokenA = a.body.data.token ?? a.body.token;
    userIdA = (a.body.data?.user ?? a.body.user).id;

    const b = await register('Karim Fouad', 'karim@example.com');
    expect(b.status).toBe(201);
    tokenB = b.body.data.token ?? b.body.token;
    userIdB = (b.body.data?.user ?? b.body.user).id;

    const c = await register('Salma Adel', 'salma@example.com');
    expect(c.status).toBe(201);
    tokenC = c.body.data.token ?? c.body.token;
    userIdC = (c.body.data?.user ?? c.body.user).id;
  });

  it('refuses a duplicate email', async () => {
    const res = await register('Nour Again', 'nour@example.com');
    expect([400, 409]).toContain(res.status);
  });

  it('logs in and rejects a wrong password', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'nour@example.com', password: 'secret123' });
    expect(ok.status).toBe(200);

    const bad = await request(app).post('/api/auth/login').send({ email: 'nour@example.com', password: 'nope' });
    expect(bad.status).toBe(401);
  });

  it('returns the caller from /auth/me and refuses without a token', async () => {
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenA}`);
    expect(me.status).toBe(200);

    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);
  });
});

describe('conversations and messages', () => {
  it('creates a conversation with another user', async () => {
    const res = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ recipientUserId: userIdB });

    expect([200, 201]).toContain(res.status);
    conversationId = res.body.data.id;
    expect(conversationId).toEqual(expect.any(String));
  });

  it('reuses the same conversation instead of duplicating it', async () => {
    const again = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ recipientUserId: userIdA });

    expect(again.body.data.id).toBe(conversationId);
  });

  it('lists the conversation for both members', async () => {
    const mine = await request(app).get('/api/conversations').set('Authorization', `Bearer ${tokenA}`);
    expect(mine.status).toBe(200);
    const ids = (mine.body.data ?? []).map((c: { id: string }) => c.id);
    expect(ids).toContain(conversationId);

    const theirs = await request(app).get('/api/conversations').set('Authorization', `Bearer ${tokenB}`);
    expect((theirs.body.data ?? []).map((c: { id: string }) => c.id)).toContain(conversationId);
  });

  it('sends a message', async () => {
    const res = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'شغل النهاردة خلص' });

    expect([200, 201]).toContain(res.status);
    expect(res.body.data.content).toBe('شغل النهاردة خلص');
  });

  it('rejects an empty message', async () => {
    const res = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: '   ' });
    expect(res.status).toBe(400);
  });

  it('lists the messages of the conversation', async () => {
    const res = await request(app)
      .get(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(200);
    const payload = res.body.data;
    const list = Array.isArray(payload) ? payload : (payload?.messages ?? payload?.items ?? []);
    const contents = list.map((m: { content: string }) => m.content);
    expect(contents).toContain('شغل النهاردة خلص');
  });

  it('keeps a third user out of the conversation', async () => {
    const read = await request(app)
      .get(`/api/conversations/${conversationId}`)
      .set('Authorization', `Bearer ${tokenC}`);
    expect([403, 404]).toContain(read.status);

    const write = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenC}`)
      .send({ content: 'دخول مش مسموح' });
    expect([403, 404]).toContain(write.status);
  });

  it('answers 404 for an unknown route', async () => {
    const res = await request(app).get('/api/nothing-here').set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });
});

describe('messages written in the same millisecond', () => {
  it('pages through them once each, with no repeats and no gaps', async () => {
    const sent: string[] = [];
    for (const content of ['same-ms one', 'same-ms two', 'same-ms three']) {
      const res = await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ content });
      expect(res.status).toBe(201);
      sent.push(res.body.data.id);
    }

    // One timestamp for all three, as a burst of inserts can produce.
    const stamp = new Date();
    await prisma.message.updateMany({ where: { id: { in: sent } }, data: { createdAt: stamp } });

    const pageOf = async (page: number) => {
      const res = await request(app)
        .get(`/api/conversations/${conversationId}/messages?page=${page}&limit=2`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(res.status).toBe(200);
      const payload = res.body.data;
      return (Array.isArray(payload) ? payload : (payload?.messages ?? payload?.items ?? [])) as {
        id: string;
      }[];
    };

    const seen: string[] = [];
    for (let page = 1; page <= 3; page++) {
      for (const message of await pageOf(page)) seen.push(message.id);
    }

    const seenOnce = seen.filter((id) => sent.includes(id));
    expect(new Set(seenOnce).size).toBe(seenOnce.length);
    expect(new Set(seenOnce)).toEqual(new Set(sent));
  });
});

describe('message pagination', () => {
  it('rejects a page that is not a whole number instead of failing on the database', async () => {
    const res = await request(app)
      .get(`/api/conversations/${conversationId}/messages?page=abc`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects a limit that is not a whole number', async () => {
    const res = await request(app)
      .get(`/api/conversations/${conversationId}/messages?limit=abc`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(400);
  });

  it('clamps page 0 to the first page', async () => {
    const res = await request(app)
      .get(`/api/conversations/${conversationId}/messages?page=0`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.data.pagination.page).toBe(1);
  });

  it('caps the page size at 100', async () => {
    const res = await request(app)
      .get(`/api/conversations/${conversationId}/messages?limit=9999`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.data.pagination.limit).toBe(100);
  });
});
