import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';

const app = createApp();
const prisma = getPrismaClient();

let token = '';
let memberId = '';
const plan = {
  id: '44444444-4444-4444-8444-444444444444',
  name: 'Monthly',
  priceCents: 45000,
  durationDays: 30,
};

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
  await prisma.subscription.deleteMany();
  await prisma.member.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.membershipPlan.create({ data: plan });

  const member = await request(app)
    .post('/api/members')
    .set('Authorization', `Bearer ${token}`)
    .send({ fullName: 'Yara Adel', email: 'yara@example.com' });
  memberId = member.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

const subscribe = (body: Record<string, unknown>) =>
  request(app)
    .post('/api/subscriptions')
    .set('Authorization', `Bearer ${token}`)
    .send(body);

const post = (path: string, body: Record<string, unknown> = {}) =>
  request(app).post(path).set('Authorization', `Bearer ${token}`).send(body);

/**
 * A calendar day relative to today. The freeze tests pinned December 2026 as a
 * running membership, so the morning the year turned they were freezing an
 * expired subscription and failed with a 409 nobody had changed.
 */
const dayFromToday = (offsetDays: number): string => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
};

describe('POST /api/subscriptions', () => {
  it('runs for the length of the plan from the start date', async () => {
    const startDate = dayFromToday(-10);
    const res = await subscribe({ memberId, planId: plan.id, startDate });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('ACTIVE');
    expect(res.body.data.startDate.slice(0, 10)).toBe(startDate);
    expect(res.body.data.endDate.slice(0, 10)).toBe(dayFromToday(-10 + plan.durationDays));
    expect(res.body.data.plan.name).toBe('Monthly');
    expect(res.body.data.member.fullName).toBe('Yara Adel');
  });

  it('refuses a second open subscription for the same member', async () => {
    await subscribe({ memberId, planId: plan.id });

    const res = await subscribe({ memberId, planId: plan.id });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('answers 404 for a member that does not exist', async () => {
    const res = await subscribe({
      memberId: '55555555-5555-4555-8555-555555555555',
      planId: plan.id,
    });

    expect(res.status).toBe(404);
  });

  it('refuses a plan that does not exist and an unreadable start date', async () => {
    const badPlan = await subscribe({ memberId, planId: '66666666-6666-4666-8666-666666666666' });
    expect(badPlan.status).toBe(400);
    expect(badPlan.body.error.code).toBe('PLAN_NOT_FOUND');

    const badDate = await subscribe({ memberId, planId: plan.id, startDate: '2026-13-45' });
    expect(badDate.status).toBe(422);
  });
});

describe('freeze and resume', () => {
  it('pushes the end date out by the days the membership was frozen', async () => {
    const created = await subscribe({ memberId, planId: plan.id, startDate: dayFromToday(-10) });
    const id = created.body.data.id;
    const originalEnd = created.body.data.endDate;

    const frozenUntil = dayFromToday(40);
    const frozen = await post(`/api/subscriptions/${id}/freeze`, { frozenUntil });
    expect(frozen.status).toBe(200);
    expect(frozen.body.data.status).toBe('FROZEN');
    expect(frozen.body.data.frozenUntil.slice(0, 10)).toBe(frozenUntil);
    expect(frozen.body.data.endDate).toBe(originalEnd);

    const resumed = await post(`/api/subscriptions/${id}/unfreeze`);
    expect(resumed.status).toBe(200);
    expect(resumed.body.data.status).toBe('ACTIVE');
    expect(new Date(resumed.body.data.endDate).getTime()).toBeGreaterThanOrEqual(
      new Date(originalEnd).getTime()
    );
    expect(resumed.body.data.frozenFrom).toBeNull();
  });

  it('refuses to freeze a subscription that is not active', async () => {
    const created = await subscribe({ memberId, planId: plan.id });
    const id = created.body.data.id;
    await post(`/api/subscriptions/${id}/cancel`);

    const res = await post(`/api/subscriptions/${id}/freeze`, { frozenUntil: dayFromToday(40) });

    expect(res.status).toBe(409);
  });

  it('refuses a freeze that ends before the subscription would', async () => {
    const created = await subscribe({ memberId, planId: plan.id, startDate: dayFromToday(-10) });

    const res = await post(`/api/subscriptions/${created.body.data.id}/freeze`, {
      frozenUntil: dayFromToday(10),
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('FREEZE_OUT_OF_RANGE');
  });
});

describe('cancel and expiry', () => {
  it('cancels once and refuses a second cancel', async () => {
    const created = await subscribe({ memberId, planId: plan.id });
    const id = created.body.data.id;

    const first = await post(`/api/subscriptions/${id}/cancel`);
    expect(first.status).toBe(200);
    expect(first.body.data.status).toBe('CANCELLED');

    const second = await post(`/api/subscriptions/${id}/cancel`);
    expect(second.status).toBe(409);
  });

  it('marks a subscription whose end date has passed as expired', async () => {
    const created = await subscribe({ memberId, planId: plan.id, startDate: '2026-01-01' });
    const id = created.body.data.id;

    const sweep = await post('/api/subscriptions/expire');
    expect(sweep.status).toBe(200);
    expect(sweep.body.data.expired).toBe(1);

    const after = await request(app)
      .get(`/api/subscriptions/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.body.data.status).toBe('EXPIRED');

    // Running it again changes nothing.
    const again = await post('/api/subscriptions/expire');
    expect(again.body.data.expired).toBe(0);
  });

  it('leaves a subscription that is still running alone', async () => {
    const created = await subscribe({ memberId, planId: plan.id });
    const sweep = await post('/api/subscriptions/expire');

    expect(sweep.body.data.expired).toBe(0);

    const after = await request(app)
      .get(`/api/subscriptions/${created.body.data.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.body.data.status).toBe('ACTIVE');
  });
});

describe('listing and access', () => {
  it('filters by status and validates the page', async () => {
    const created = await subscribe({ memberId, planId: plan.id });
    await post(`/api/subscriptions/${created.body.data.id}/cancel`);

    const cancelled = await request(app)
      .get('/api/subscriptions?status=CANCELLED')
      .set('Authorization', `Bearer ${token}`);
    expect(cancelled.body.data).toHaveLength(1);

    const active = await request(app)
      .get('/api/subscriptions?status=ACTIVE')
      .set('Authorization', `Bearer ${token}`);
    expect(active.body.data).toHaveLength(0);

    const badPage = await request(app)
      .get('/api/subscriptions?page=abc')
      .set('Authorization', `Bearer ${token}`);
    expect(badPage.status).toBe(422);
  });

  it('answers 401 without a token', async () => {
    const res = await request(app).get('/api/subscriptions');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_REQUIRED');
  });
});

describe('status tells the truth', () => {
  it('reports a subscription whose end date passed as expired on read', async () => {
    const created = await subscribe({ memberId, planId: plan.id, startDate: '2026-01-01' });
    const id = created.body.data.id;

    const res = await request(app)
      .get(`/api/subscriptions/${id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('EXPIRED');
  });
});

describe('the member and the subscription agree on the plan', () => {
  it('moves the member onto the plan they bought', async () => {
    const other = {
      id: 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',
      name: 'Quarterly',
      priceCents: 120000,
      durationDays: 90,
    };
    await prisma.membershipPlan.create({ data: other });

    // Put the member on the monthly plan first, then sell them the quarterly one.
    await request(app)
      .patch(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ planId: plan.id });

    const before = await request(app)
      .get(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(before.body.data.planId).toBe(plan.id);

    const created = await subscribe({ memberId, planId: other.id });
    expect(created.status).toBe(201);

    const after = await request(app)
      .get(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.body.data.planId).toBe(other.id);
  });

  it('takes the member off the plan when the subscription is cancelled', async () => {
    const created = await subscribe({ memberId, planId: plan.id });
    await post(`/api/subscriptions/${created.body.data.id}/cancel`);

    const after = await request(app)
      .get(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.body.data.planId).toBeNull();
  });

  it('takes the member off the plan when the membership expires', async () => {
    await subscribe({ memberId, planId: plan.id, startDate: '2026-01-01' });
    await post('/api/subscriptions/expire');

    const after = await request(app)
      .get(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.body.data.planId).toBeNull();
  });
});
