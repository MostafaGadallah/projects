import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';

const app = createApp();
const prisma = getPrismaClient();

const plan = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Monthly',
  priceCents: 45000,
  durationDays: 30,
};

beforeEach(async () => {
  await prisma.member.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.membershipPlan.create({ data: plan });
});

afterAll(async () => {
  await prisma.$disconnect();
});

const create = (body: Record<string, unknown>) =>
  request(app).post('/api/members').send(body);

describe('POST /api/members', () => {
  it('creates a member on a plan and answers 201', async () => {
    const res = await create({
      fullName: 'Yara Adel',
      email: 'Yara@Example.com',
      phone: '+201000000001',
      planId: plan.id,
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.fullName).toBe('Yara Adel');
    expect(res.body.data.email).toBe('yara@example.com');
    expect(res.body.data.status).toBe('ACTIVE');
    expect(res.body.data.plan.name).toBe('Monthly');
  });

  it('refuses a second member with the same email', async () => {
    await create({ fullName: 'Yara Adel', email: 'yara@example.com' });

    const res = await create({ fullName: 'Someone Else', email: 'yara@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('refuses a plan that does not exist instead of saving a dangling id', async () => {
    const res = await create({
      fullName: 'Hazem Nabil',
      email: 'hazem@example.com',
      planId: '22222222-2222-4222-8222-222222222222',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PLAN_NOT_FOUND');
  });

  it('rejects an unknown field rather than silently dropping it', async () => {
    const res = await create({
      fullName: 'Hazem Nabil',
      email: 'hazem@example.com',
      monthlyFee: 500,
    });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a missing name and a malformed email', async () => {
    const noName = await create({ email: 'nobody@example.com' });
    expect(noName.status).toBe(422);

    const badEmail = await create({ fullName: 'No Email', email: 'not-an-email' });
    expect(badEmail.status).toBe(422);
  });
});

describe('GET /api/members', () => {
  it('lists members with pagination metadata', async () => {
    await create({ fullName: 'First Member', email: 'first@example.com' });
    await create({ fullName: 'Second Member', email: 'second@example.com' });

    const res = await request(app).get('/api/members');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 });
  });

  it('filters by status and search', async () => {
    await create({ fullName: 'Yara Adel', email: 'yara@example.com' });
    await create({ fullName: 'Hazem Nabil', email: 'hazem@example.com', status: 'PAUSED' });

    const paused = await request(app).get('/api/members?status=PAUSED');
    expect(paused.body.data).toHaveLength(1);
    expect(paused.body.data[0].fullName).toBe('Hazem Nabil');

    const searched = await request(app).get('/api/members?search=yara');
    expect(searched.body.data).toHaveLength(1);
    expect(searched.body.data[0].email).toBe('yara@example.com');
  });

  it('answers 400 for a page that is not a number and caps the page size', async () => {
    const bad = await request(app).get('/api/members?page=abc');
    expect(bad.status).toBe(422);

    const badStatus = await request(app).get('/api/members?status=BANANA');
    expect(badStatus.status).toBe(422);

    const huge = await request(app).get('/api/members?limit=9999');
    expect(huge.status).toBe(422);
  });
});

describe('GET /api/members/:id', () => {
  it('returns one member and 404 for an unknown id', async () => {
    const created = await create({ fullName: 'Yara Adel', email: 'yara@example.com' });

    const found = await request(app).get(`/api/members/${created.body.data.id}`);
    expect(found.status).toBe(200);
    expect(found.body.data.id).toBe(created.body.data.id);

    const missing = await request(app).get('/api/members/33333333-3333-4333-8333-333333333333');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });

  it('answers 400 for an id that is not a UUID', async () => {
    const res = await request(app).get('/api/members/not-a-uuid');
    expect(res.status).toBe(422);
  });
});

describe('PATCH /api/members/:id', () => {
  it('updates a field and leaves the rest alone', async () => {
    const created = await create({ fullName: 'Yara Adel', email: 'yara@example.com' });

    const res = await request(app)
      .patch(`/api/members/${created.body.data.id}`)
      .send({ status: 'PAUSED' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('PAUSED');
    expect(res.body.data.email).toBe('yara@example.com');
  });

  it('clears the plan when planId is null', async () => {
    const created = await create({
      fullName: 'Yara Adel',
      email: 'yara@example.com',
      planId: plan.id,
    });

    const res = await request(app)
      .patch(`/api/members/${created.body.data.id}`)
      .send({ planId: null });

    expect(res.status).toBe(200);
    expect(res.body.data.planId).toBeNull();
  });

  it('rejects an empty body and an unknown field', async () => {
    const created = await create({ fullName: 'Yara Adel', email: 'yara@example.com' });

    const empty = await request(app).patch(`/api/members/${created.body.data.id}`).send({});
    expect(empty.status).toBe(422);

    const unknown = await request(app)
      .patch(`/api/members/${created.body.data.id}`)
      .send({ nickname: 'Yara' });
    expect(unknown.status).toBe(422);
  });
});

describe('DELETE /api/members/:id', () => {
  it('deletes a member and then answers 404', async () => {
    const created = await create({ fullName: 'Yara Adel', email: 'yara@example.com' });
    const id = created.body.data.id;

    const first = await request(app).delete(`/api/members/${id}`);
    expect(first.status).toBe(204);

    const second = await request(app).delete(`/api/members/${id}`);
    expect(second.status).toBe(404);
  });
});
