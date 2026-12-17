import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';

const app = createApp();
const prisma = getPrismaClient();

let token = '';
let memberId = '';
let subscriptionId = '';

const plan = {
  id: 'abababab-abab-4bab-8bab-abababababab',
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
  await prisma.payment.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.member.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.membershipPlan.create({ data: plan });

  const member = await post('/api/members', { fullName: 'Yara Adel', email: 'yara@example.com' });
  memberId = member.body.data.id;
  const subscription = await post('/api/subscriptions', { memberId, planId: plan.id });
  subscriptionId = subscription.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/stats/overview', () => {
  it('counts members, subscriptions, revenue and check-ins from the tables', async () => {
    await post('/api/members', { fullName: 'Hazem Nabil', email: 'hazem@example.com', status: 'PAUSED' });
    await post('/api/payments', { subscriptionId, amountCents: 45000 });
    await post('/api/check-ins', { memberId });

    const res = await get('/api/stats/overview');

    expect(res.status).toBe(200);
    expect(res.body.data.members.total).toBe(2);
    expect(res.body.data.members.byStatus).toEqual({ ACTIVE: 1, PAUSED: 1 });
    expect(res.body.data.subscriptions.active).toBe(1);
    expect(res.body.data.revenue.thisMonthCents).toBe(45000);
    expect(res.body.data.checkIns.today).toBe(1);
    expect(res.body.data.checkIns.lastSevenDays).toBe(1);
    expect(res.body.data.generatedAt).toEqual(expect.any(String));
  });

  it('leaves a payment from last month out of this month', async () => {
    const now = new Date();
    const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15));

    await prisma.payment.create({
      data: {
        subscriptionId,
        amountCents: 30000,
        method: 'CASH',
        reference: 'PAY-OLDONE1',
        paidAt: lastMonth,
      },
    });

    const res = await get('/api/stats/overview');

    expect(res.body.data.revenue.thisMonthCents).toBe(0);
    expect(res.body.data.revenue.lastMonthCents).toBe(30000);
  });

  it('reports a refund in the month it happened', async () => {
    const payment = await post('/api/payments', { subscriptionId, amountCents: 45000 });
    await post(`/api/payments/${payment.body.data.id}/refund`);

    const res = await get('/api/stats/overview');

    expect(res.body.data.revenue.refundedThisMonthCents).toBe(45000);
    expect(res.body.data.revenue.thisMonthCents).toBe(0);
  });

  it('counts a subscription that ends within the week as expiring soon', async () => {
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) },
    });

    const res = await get('/api/stats/overview');

    expect(res.body.data.subscriptions.expiringInSevenDays).toBe(1);
  });

  it('answers zero rather than nothing on an empty gym', async () => {
    await prisma.payment.deleteMany();
    await prisma.checkIn.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.member.deleteMany();

    const res = await get('/api/stats/overview');

    expect(res.body.data.members.total).toBe(0);
    expect(res.body.data.members.byStatus).toEqual({});
    expect(res.body.data.revenue.thisMonthCents).toBe(0);
    expect(res.body.data.checkIns.today).toBe(0);
  });

  it('answers 401 without a token', async () => {
    const res = await request(app).get('/api/stats/overview');
    expect(res.status).toBe(401);
  });
});
