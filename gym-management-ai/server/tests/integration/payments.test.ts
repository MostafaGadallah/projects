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
  id: '99999999-9999-4999-8999-999999999999',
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

describe('POST /api/payments', () => {
  it('takes one payment when two arrive together for the same subscription', async () => {
    const body = { subscriptionId, amountCents: plan.priceCents, method: 'CARD' };
    const answers = await Promise.all([post('/api/payments', body), post('/api/payments', body)]);

    expect(answers.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await prisma.payment.count({ where: { subscriptionId, status: 'PAID' } })).toBe(1);
  });

  it('records a payment with a reference and the method', async () => {
    const res = await post('/api/payments', {
      subscriptionId,
      amountCents: plan.priceCents,
      method: 'CARD',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PAID');
    expect(res.body.data.method).toBe('CARD');
    expect(res.body.data.amountCents).toBe(plan.priceCents);
    expect(res.body.data.reference).toMatch(/^PAY-[A-Z0-9]{8}$/);
  });

  it('refuses a second payment on a subscription that is already paid', async () => {
    await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });

    const second = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALREADY_PAID');
  });

  it('starts a pending subscription once it is paid for', async () => {
    await prisma.subscription.update({ where: { id: subscriptionId }, data: { status: 'PENDING' } });

    const res = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });
    expect(res.status).toBe(201);

    const after = await get(`/api/subscriptions/${subscriptionId}`);
    expect(after.body.data.status).toBe('ACTIVE');
  });

  it('refuses a payment on a cancelled subscription', async () => {
    await post(`/api/subscriptions/${subscriptionId}/cancel`);

    const res = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SUBSCRIPTION_CLOSED');
  });

  it('refuses a fractional amount, a zero amount and an unknown field', async () => {
    const fractional = await post('/api/payments', { subscriptionId, amountCents: 450.5 });
    expect(fractional.status).toBe(422);

    const zero = await post('/api/payments', { subscriptionId, amountCents: 0 });
    expect(zero.status).toBe(422);

    const unknown = await post('/api/payments', {
      subscriptionId,
      amountCents: 100,
      currency: 'EGP',
    });
    expect(unknown.status).toBe(422);
  });

  it('answers 404 for a subscription that does not exist', async () => {
    const res = await post('/api/payments', {
      subscriptionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      amountCents: 100,
    });
    expect(res.status).toBe(404);
  });
});

describe('POST /api/payments/:id/refund', () => {
  it('marks the payment refunded and stops the membership', async () => {
    const payment = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });
    const id = payment.body.data.id;

    const refund = await post(`/api/payments/${id}/refund`);

    expect(refund.status).toBe(200);
    expect(refund.body.data.status).toBe('REFUNDED');
    expect(refund.body.data.refundedAt).not.toBeNull();

    const subscription = await get(`/api/subscriptions/${subscriptionId}`);
    expect(subscription.body.data.status).toBe('CANCELLED');
  });

  it('refuses to refund the same payment twice', async () => {
    const payment = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });
    const id = payment.body.data.id;
    await post(`/api/payments/${id}/refund`);

    const second = await post(`/api/payments/${id}/refund`);
    expect(second.status).toBe(409);
  });
});

describe('GET /api/payments', () => {
  it('lists payments and filters by subscription and status', async () => {
    const payment = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });

    const all = await get('/api/payments');
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(1);
    expect(all.body.meta.total).toBe(1);

    const bySubscription = await get(`/api/payments?subscriptionId=${subscriptionId}`);
    expect(bySubscription.body.data).toHaveLength(1);

    await post(`/api/payments/${payment.body.data.id}/refund`);
    const refunded = await get('/api/payments?status=REFUNDED');
    expect(refunded.body.data).toHaveLength(1);
  });

  it('validates the page and answers 401 without a token', async () => {
    const badPage = await get('/api/payments?page=abc');
    expect(badPage.status).toBe(422);

    const anonymous = await request(app).get('/api/payments');
    expect(anonymous.status).toBe(401);
  });
});

describe('a refund leaves no trace of the plan', () => {
  it('takes the member off the plan the refunded payment paid for', async () => {
    const payment = await post('/api/payments', { subscriptionId, amountCents: plan.priceCents });
    expect(payment.status).toBe(201);

    const before = await get(`/api/members/${memberId}`);
    expect(before.body.data.planId).toBe(plan.id);

    await post(`/api/payments/${payment.body.data.id}/refund`);

    const after = await get(`/api/members/${memberId}`);
    expect(after.body.data.planId).toBeNull();
  });
});
