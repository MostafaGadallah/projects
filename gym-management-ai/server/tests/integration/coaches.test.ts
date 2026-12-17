import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';

const app = createApp();
const prisma = getPrismaClient();

let token = '';
let coachId = '';
let memberId = '';

const post = (path: string, body: Record<string, unknown> = {}) =>
  request(app).post(path).set('Authorization', `Bearer ${token}`).send(body);

const get = (path: string) => request(app).get(path).set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  await prisma.coachAssignment.deleteMany();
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
  await prisma.coachAssignment.deleteMany();
  await prisma.user.deleteMany({ where: { role: 'COACH' } });
  await prisma.member.deleteMany();

  const coach = await prisma.user.create({
    data: {
      email: `coach-${Date.now()}@example.com`,
      fullName: 'Coach Rana',
      passwordHash: 'not-used-in-this-test',
      role: 'COACH',
    },
  });
  coachId = coach.id;

  const member = await post('/api/members', { fullName: 'Yara Adel', email: 'yara@example.com' });
  memberId = member.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/coach-assignments', () => {
  it('assigns a coach to a member', async () => {
    const res = await post('/api/coach-assignments', { coachId, memberId });

    expect(res.status).toBe(201);
    expect(res.body.data.coachId).toBe(coachId);
    expect(res.body.data.memberId).toBe(memberId);
    expect(res.body.data.coach.fullName).toBe('Coach Rana');
    expect(res.body.data.endedAt).toBeNull();
  });

  it('refuses an account that is not a coach', async () => {
    const owner = await prisma.user.findUnique({ where: { email: 'owner@example.com' } });

    const res = await post('/api/coach-assignments', { coachId: owner!.id, memberId });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('COACH_ROLE_REQUIRED');
  });

  it('refuses a second coach for a member who already has one', async () => {
    await post('/api/coach-assignments', { coachId, memberId });

    const other = await prisma.user.create({
      data: {
        email: 'coach-two@example.com',
        fullName: 'Coach Tarek',
        passwordHash: 'not-used-in-this-test',
        role: 'COACH',
      },
    });

    const res = await post('/api/coach-assignments', { coachId: other.id, memberId });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_ASSIGNED');
  });

  it('answers 404 for a member or a coach that does not exist', async () => {
    const noMember = await post('/api/coach-assignments', {
      coachId,
      memberId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    });
    expect(noMember.status).toBe(404);

    const noCoach = await post('/api/coach-assignments', {
      coachId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      memberId,
    });
    expect(noCoach.status).toBe(404);
  });
});

describe('ending an assignment', () => {
  it('ends it once and keeps the row for the history', async () => {
    const created = await post('/api/coach-assignments', { coachId, memberId });
    const id = created.body.data.id;

    const ended = await post(`/api/coach-assignments/${id}/end`);
    expect(ended.status).toBe(200);
    expect(ended.body.data.endedAt).not.toBeNull();

    const history = await get('/api/coach-assignments?active=false');
    expect(history.body.data).toHaveLength(1);

    const second = await post(`/api/coach-assignments/${id}/end`);
    expect(second.status).toBe(409);
  });

  it('lets the member take a new coach once the old one ended', async () => {
    const created = await post('/api/coach-assignments', { coachId, memberId });
    await post(`/api/coach-assignments/${created.body.data.id}/end`);

    const res = await post('/api/coach-assignments', { coachId, memberId });
    expect(res.status).toBe(201);
  });
});

describe('GET /api/coach-assignments', () => {
  it('filters by coach and by active state, and validates the page', async () => {
    await post('/api/coach-assignments', { coachId, memberId });

    const active = await get(`/api/coach-assignments?coachId=${coachId}&active=true`);
    expect(active.body.data).toHaveLength(1);

    const ended = await get(`/api/coach-assignments?coachId=${coachId}&active=false`);
    expect(ended.body.data).toHaveLength(0);

    const badPage = await get('/api/coach-assignments?page=abc');
    expect(badPage.status).toBe(422);
  });

  it('answers 401 without a token', async () => {
    const res = await request(app).get('/api/coach-assignments');
    expect(res.status).toBe(401);
  });
});
