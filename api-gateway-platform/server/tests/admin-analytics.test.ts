import supertest from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';

const app = createApp();
const request = supertest(app);

jest.setTimeout(60000);

let adminToken = '';
let developerToken = '';

const register = async (body: Record<string, unknown>) => {
  const res = await request.post('/api/auth/register').send(body);
  return res.body.data as { token: string };
};

beforeAll(async () => {
  await prisma.apiRequestLog.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.rateLimitPolicy.deleteMany();
  await prisma.apiProject.deleteMany();
  await prisma.user.deleteMany();

  adminToken = (await register({ name: 'Stats Admin', email: 'stats-admin@test.local', password: 'Password123!', role: 'ADMIN' })).token;
  developerToken = (await register({ name: 'Stats Dev', email: 'stats-dev@test.local', password: 'Password123!' })).token;

  const project = await request
    .post('/api/projects')
    .set('Authorization', `Bearer ${developerToken}`)
    .send({ name: 'Stats Project' });
  const projectId = project.body.data.project.id as string;

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

  // Older traffic: 200 failures, 50 of them rate limited.
  await prisma.apiRequestLog.createMany({
    data: Array.from({ length: 200 }, (_, i) => ({
      requestId: `stats-old-${i}`,
      projectId,
      method: 'GET',
      path: '/demo-api/products',
      statusCode: i < 50 ? 429 : 500,
      responseTimeMs: 100,
      requestTimestamp: hourAgo,
    })),
  });

  // Newer traffic: 1000 successful requests, which is all the old implementation
  // ever looked at.
  await prisma.apiRequestLog.createMany({
    data: Array.from({ length: 1000 }, (_, i) => ({
      requestId: `stats-new-${i}`,
      projectId,
      method: 'GET',
      path: '/demo-api/products',
      statusCode: 200,
      responseTimeMs: 10,
      requestTimestamp: new Date(),
    })),
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/admin/analytics', () => {
  it('counts every request in the table, not just the newest thousand', async () => {
    const res = await request
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const stats = res.body.data;

    expect(stats.totalRequests).toBe(1200);
    expect(stats.successfulRequests).toBe(1000);
    // The 200 older failures are outside the newest 1000 rows. They still happened.
    expect(stats.errorRequests).toBe(200);
    expect(stats.rateLimitedRequests).toBe(50);
    expect(stats.successfulRequests + stats.errorRequests).toBe(stats.totalRequests);
  });

  it('averages latency over the whole table', async () => {
    const res = await request
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);

    // (1000 * 10ms + 200 * 100ms) / 1200 = 25ms. The newest 1000 alone average 10ms.
    expect(res.body.data.averageLatencyMs).toBe(25);
  });

  it('refuses a developer asking for the system analytics', async () => {
    const res = await request
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${developerToken}`);

    expect(res.status).toBe(403);
  });
});
