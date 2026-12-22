import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';
import { localDayWindow } from '../../src/shared/utils/gym-day.js';

const app = createApp();
const prisma = getPrismaClient();

let token = '';
let memberId = '';
let subscriptionId = '';
const plan = {
  id: '77777777-7777-4777-8777-777777777777',
  name: 'Monthly',
  priceCents: 45000,
  durationDays: 30,
};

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
  await prisma.checkIn.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.member.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.membershipPlan.create({ data: plan });

  const member = await post('/api/members', { fullName: 'Yara Adel', email: 'yara@example.com' });
  memberId = member.body.data.id;

  // A running subscription that started 5 days ago.
  const start = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const subscription = await post('/api/subscriptions', {
    memberId,
    planId: plan.id,
    startDate: start,
  });
  subscriptionId = subscription.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/check-ins', () => {
  it('records a visit for a member with a running subscription', async () => {
    const res = await post('/api/check-ins', { memberId });

    expect(res.status).toBe(201);
    expect(res.body.data.memberId).toBe(memberId);
    expect(res.body.data.subscriptionId).toBe(subscriptionId);
    expect(res.body.data.member.fullName).toBe('Yara Adel');
  });

  it('records one visit when two check-ins for the same member arrive together', async () => {
    const answers = await Promise.all([
      post('/api/check-ins', { memberId }),
      post('/api/check-ins', { memberId }),
    ]);

    expect(answers.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await prisma.checkIn.count({ where: { memberId } })).toBe(1);
  });

  it('refuses a second visit on the same day and says when the first was', async () => {
    await post('/api/check-ins', { memberId });

    const second = await post('/api/check-ins', { memberId });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALREADY_CHECKED_IN');
    expect(second.body.error.message).toContain('already checked in today');
  });

  it('turns away a member with no subscription at all', async () => {
    const other = await post('/api/members', {
      fullName: 'Hazem Nabil',
      email: 'hazem@example.com',
    });

    const res = await post('/api/check-ins', { memberId: other.body.data.id });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_SUBSCRIPTION');
  });

  it('turns away a frozen subscription', async () => {
    await post(`/api/subscriptions/${subscriptionId}/freeze`, { frozenUntil: '2027-06-01' });

    const res = await post('/api/check-ins', { memberId });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SUBSCRIPTION_NOT_ACTIVE');
  });

  it('turns away a membership that has ended and marks it expired', async () => {
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { endDate: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });

    const res = await post('/api/check-ins', { memberId });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SUBSCRIPTION_EXPIRED');

    const after = await get(`/api/subscriptions/${subscriptionId}`);
    expect(after.body.data.status).toBe('EXPIRED');
  });

  it('answers 404 for a member that does not exist', async () => {
    const res = await post('/api/check-ins', {
      memberId: '88888888-8888-4888-8888-888888888888',
    });

    expect(res.status).toBe(404);
  });

  it('answers 401 without a token', async () => {
    const res = await request(app).post('/api/check-ins').send({ memberId });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/check-ins', () => {
  it('lists today and filters by member and date', async () => {
    await post('/api/check-ins', { memberId });
    const today = new Date().toISOString().slice(0, 10);

    const all = await get('/api/check-ins');
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(1);
    expect(all.body.meta.total).toBe(1);

    const byMember = await get(`/api/check-ins?memberId=${memberId}`);
    expect(byMember.body.data).toHaveLength(1);

    const byDate = await get(`/api/check-ins?date=${today}`);
    expect(byDate.body.data).toHaveLength(1);

    const otherDay = await get('/api/check-ins?date=2020-01-01');
    expect(otherDay.body.data).toHaveLength(0);
  });

  it('validates the page and the date', async () => {
    const badPage = await get('/api/check-ins?page=abc');
    expect(badPage.status).toBe(422);

    const badDate = await get('/api/check-ins?date=2026-13-45');
    expect(badDate.status).toBe(422);
  });
});

describe('the gym day', () => {
  it('does not let a check-in one minute before local midnight block today', async () => {
    const { start } = localDayWindow(new Date(), 'Africa/Cairo');
    await prisma.checkIn.create({
      data: { memberId, checkedInAt: new Date(start.getTime() - 60_000) },
    });

    const res = await post('/api/check-ins', { memberId });
    expect(res.status).toBe(201);
  });

  it('files that check-in under the previous local day', async () => {
    const { start } = localDayWindow(new Date(), 'Africa/Cairo');
    const justBeforeMidnight = new Date(start.getTime() - 60_000);
    await prisma.checkIn.create({ data: { memberId, checkedInAt: justBeforeMidnight } });

    const localYesterday = new Date(start.getTime() - 12 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const res = await get(`/api/check-ins?date=${localYesterday}`);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBeDefined();
  });
});
