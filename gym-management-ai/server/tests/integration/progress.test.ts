import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';

const app = createApp();
const prisma = getPrismaClient();

let token = '';
let memberId = '';

const post = (path: string, body: Record<string, unknown> = {}) =>
  request(app).post(path).set('Authorization', `Bearer ${token}`).send(body);

const get = (path: string) => request(app).get(path).set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  await prisma.user.deleteMany();
  await request(app)
    .post('/api/auth/register')
    .send({ fullName: 'Gym Owner', email: 'owner@example.com', password: 'owner-password' });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@example.com', password: 'owner-password' });
  token = login.body.data.token;
});

beforeEach(async () => {
  await prisma.progressMeasurement.deleteMany();
  await prisma.member.deleteMany();
  const member = await post('/api/members', { fullName: 'Yara Adel', email: 'yara@example.com' });
  memberId = member.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/progress', () => {
  it('records a measurement with a date', async () => {
    const res = await post('/api/progress', {
      memberId,
      weightKg: 72.4,
      bodyFatPct: 22.5,
      waistCm: 84,
      measuredAt: '2026-12-01',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.weightKg).toBe(72.4);
    expect(res.body.data.bodyFatPct).toBe(22.5);
    expect(res.body.data.measuredAt.slice(0, 10)).toBe('2026-12-01');
  });

  it('refuses a weight that is not plausible and an unknown field', async () => {
    const tooHeavy = await post('/api/progress', { memberId, weightKg: 900 });
    expect(tooHeavy.status).toBe(422);

    const zero = await post('/api/progress', { memberId, weightKg: 0 });
    expect(zero.status).toBe(422);

    const unknown = await post('/api/progress', { memberId, weightKg: 70, heightCm: 180 });
    expect(unknown.status).toBe(422);
  });

  it('answers 404 for a member that does not exist', async () => {
    const res = await post('/api/progress', {
      memberId: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      weightKg: 70,
    });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/progress/members/:memberId', () => {
  it('lists the newest reading first', async () => {
    await post('/api/progress', { memberId, weightKg: 74, measuredAt: '2026-11-01' });
    await post('/api/progress', { memberId, weightKg: 72, measuredAt: '2026-12-01' });

    const res = await get(`/api/progress/members/${memberId}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].weightKg).toBe(72);
    expect(res.body.meta.total).toBe(2);
  });

  it('answers 422 for a page that is not a number', async () => {
    const res = await get(`/api/progress/members/${memberId}?page=abc`);
    expect(res.status).toBe(422);
  });
});

describe('GET /api/progress/members/:memberId/trend', () => {
  it('reports the change from the first reading to the last', async () => {
    await post('/api/progress', {
      memberId,
      weightKg: 80,
      bodyFatPct: 28,
      measuredAt: '2026-10-01',
    });
    await post('/api/progress', {
      memberId,
      weightKg: 75.5,
      bodyFatPct: 24,
      measuredAt: '2026-11-01',
    });
    await post('/api/progress', { memberId, weightKg: 73, measuredAt: '2026-12-01' });

    const res = await get(`/api/progress/members/${memberId}/trend`);

    expect(res.status).toBe(200);
    const weight = res.body.data.trends.find((t: { metric: string }) => t.metric === 'weightKg');
    expect(weight).toMatchObject({ first: 80, last: 73, change: -7, readings: 3 });

    const bodyFat = res.body.data.trends.find(
      (t: { metric: string }) => t.metric === 'bodyFatPct'
    );
    expect(bodyFat).toMatchObject({ first: 28, last: 24, change: -4, readings: 2 });

    // Waist was never recorded: null, not a fake zero.
    const waist = res.body.data.trends.find((t: { metric: string }) => t.metric === 'waistCm');
    expect(waist).toMatchObject({ first: null, last: null, change: null, readings: 0 });
  });

  it('returns empty trends for a member with no readings', async () => {
    const res = await get(`/api/progress/members/${memberId}/trend`);

    expect(res.status).toBe(200);
    expect(res.body.data.trends.every((t: { readings: number }) => t.readings === 0)).toBe(true);
  });

  it('answers 401 without a token', async () => {
    const res = await request(app).get(`/api/progress/members/${memberId}/trend`);
    expect(res.status).toBe(401);
  });
});
