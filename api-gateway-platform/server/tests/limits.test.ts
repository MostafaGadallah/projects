import supertest from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';

// Two limits that did not hold: the request log page size (the controllers
// accept 200, the repository silently kept 100, so paging skipped rows) and an
// API key expiry far enough in the future to overflow the date (which answered
// 500 with the ORM call in the body instead of refusing the number).

const app = createApp();
const request = supertest(app);

jest.setTimeout(60000);

let ownerToken = '';
let projectId = '';

beforeAll(async () => {
  await prisma.apiRequestLog.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.rateLimitPolicy.deleteMany();
  await prisma.apiProject.deleteMany();
  await prisma.user.deleteMany();

  const registered = await request
    .post('/api/auth/register')
    .send({ name: 'Limits Dev', email: 'limits@test.local', password: 'Password123!' });
  ownerToken = registered.body.data.token;

  const project = await request
    .post('/api/projects')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Limits Project' });
  projectId = project.body.data.project.id;

  // 150 requests: more than the old 100 cap, fewer than the 200 the API allows.
  await prisma.apiRequestLog.createMany({
    data: Array.from({ length: 150 }, (_, i) => ({
      requestId: `limits-${String(i).padStart(3, '0')}`,
      projectId,
      method: 'GET',
      path: '/demo-api/products',
      statusCode: 200,
      responseTimeMs: 5,
      requestTimestamp: new Date(Date.now() - i * 1000),
    })),
  });
});

describe('the request log page size', () => {
  test('a limit of 200 returns the 150 rows it says are there', async () => {
    const res = await request
      .get(`/api/projects/${projectId}/logs?limit=200`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 200, total: 150 });
    expect(res.body.data.logs).toHaveLength(150);
  });

  test('a larger limit is capped at the 200 the endpoint documents', async () => {
    const res = await request
      .get(`/api/projects/${projectId}/logs?limit=9999`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.pagination.limit).toBe(200);
    expect(res.body.data.logs).toHaveLength(150);
  });

  test('two pages of 100 cover every request once, with no gap and no repeat', async () => {
    const first = await request
      .get(`/api/projects/${projectId}/logs?page=1&limit=100`)
      .set('Authorization', `Bearer ${ownerToken}`);
    const second = await request
      .get(`/api/projects/${projectId}/logs?page=2&limit=100`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(first.body.data.logs).toHaveLength(100);
    expect(second.body.data.logs).toHaveLength(50);
    expect(first.body.pagination.totalPages).toBe(2);

    const ids = [...first.body.data.logs, ...second.body.data.logs].map((log: { requestId: string }) => log.requestId);
    expect(new Set(ids).size).toBe(150);
  });
});

describe('an API key expiry', () => {
  test('a number of days that would overflow the date is refused, not answered with a 500', async () => {
    const res = await request
      .post(`/api/projects/${projectId}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'far future key', expiresInDays: 1000000000 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(res.body)).not.toMatch(/prisma/i);

    const keys = await request
      .get(`/api/projects/${projectId}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(keys.body.data.keys).toHaveLength(0);
  });

  test('a real number of days is still accepted and dated', async () => {
    const res = await request
      .post(`/api/projects/${projectId}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'thirty days', expiresInDays: 30 });

    expect(res.status).toBe(201);
    const expiresAt = new Date(res.body.data.apiKey.expiresAt);
    const days = (expiresAt.getTime() - Date.now()) / 86400000;
    expect(days).toBeGreaterThan(29);
    expect(days).toBeLessThan(31);
  });
});
