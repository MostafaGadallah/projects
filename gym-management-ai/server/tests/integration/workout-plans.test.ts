import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';
import { generatePlan } from '../../src/modules/workout-plans/plan-generator.js';

const app = createApp();
const prisma = getPrismaClient();

let token = '';
let memberId = '';
let subscriptionId = '';
const plan = {
  id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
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
  await prisma.workoutExercise.deleteMany();
  await prisma.workoutPlan.deleteMany();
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

describe('plan generator', () => {
  it('is deterministic and fills every requested day', () => {
    const first = generatePlan('STRENGTH', 3);
    const second = generatePlan('STRENGTH', 3);

    expect(second).toEqual(first);
    expect(first).toHaveLength(3);
    expect(first.every((day) => day.exercises.length >= 2)).toBe(true);
  });

  it('uses a different catalogue per goal', () => {
    const strength = generatePlan('STRENGTH', 2).flatMap((day) => day.exercises.map((e) => e.name));
    const endurance = generatePlan('ENDURANCE', 2).flatMap((day) => day.exercises.map((e) => e.name));

    expect(strength).toContain('Back squat');
    expect(endurance).toContain('Easy run');
    expect(endurance).not.toContain('Back squat');
  });
});

describe('POST /api/workout-plans/generate', () => {
  it('creates a draft plan with its exercises and says which engine ran', async () => {
    const res = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'STRENGTH',
      daysPerWeek: 3,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('DRAFT');
    expect(res.body.data.engine).toBe('local');
    expect(res.body.data.exercises.length).toBeGreaterThanOrEqual(6);
    expect(res.body.data.exercises[0].day).toBe(1);
    expect(res.body.data.exercises[0].position).toBe(1);
  });

  it('refuses a member whose subscription is not running', async () => {
    await post(`/api/subscriptions/${subscriptionId}/cancel`);

    const res = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'STRENGTH',
      daysPerWeek: 3,
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_ACTIVE_SUBSCRIPTION');
  });

  it('refuses a second open plan for the same member', async () => {
    await post('/api/workout-plans/generate', { memberId, goal: 'STRENGTH', daysPerWeek: 3 });

    const res = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'ENDURANCE',
      daysPerWeek: 2,
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PLAN_ALREADY_OPEN');
  });

  it('refuses an unknown goal and a day count outside 2 to 6', async () => {
    const badGoal = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'BULKING',
      daysPerWeek: 3,
    });
    expect(badGoal.status).toBe(422);

    const tooMany = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'STRENGTH',
      daysPerWeek: 9,
    });
    expect(tooMany.status).toBe(422);
  });

  it('answers 404 for a member that does not exist', async () => {
    const res = await post('/api/workout-plans/generate', {
      memberId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      goal: 'STRENGTH',
      daysPerWeek: 3,
    });
    expect(res.status).toBe(404);
  });
});

describe('approving and listing plans', () => {
  it('approves a draft once and refuses a second approval', async () => {
    const created = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'WEIGHT_LOSS',
      daysPerWeek: 2,
    });
    const id = created.body.data.id;

    const approved = await post(`/api/workout-plans/${id}/approve`);
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('APPROVED');
    expect(approved.body.data.approvedAt).not.toBeNull();

    const again = await post(`/api/workout-plans/${id}/approve`);
    expect(again.status).toBe(409);
  });

  it('lists plans by member and status and validates the page', async () => {
    const created = await post('/api/workout-plans/generate', {
      memberId,
      goal: 'ENDURANCE',
      daysPerWeek: 2,
    });

    const mine = await get(`/api/workout-plans?memberId=${memberId}`);
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0]._count.exercises).toBeGreaterThan(0);

    const drafts = await get('/api/workout-plans?status=DRAFT');
    expect(drafts.body.data).toHaveLength(1);

    const approved = await get('/api/workout-plans?status=APPROVED');
    expect(approved.body.data).toHaveLength(0);

    const badPage = await get('/api/workout-plans?page=abc');
    expect(badPage.status).toBe(422);

    const one = await get(`/api/workout-plans/${created.body.data.id}`);
    expect(one.status).toBe(200);
    expect(one.body.data.exercises).toHaveLength(created.body.data.exercises.length);
  });

  it('answers 401 without a token', async () => {
    const res = await request(app).get('/api/workout-plans');
    expect(res.status).toBe(401);
  });
});
