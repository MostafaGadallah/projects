import supertest from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';

const app = createApp();
const request = supertest(app);

jest.setTimeout(30000);

let adminToken = '';
let ownerToken = '';
let projectId = '';
let otherProjectId = '';

const register = async (body: Record<string, unknown>) => {
  const res = await request.post('/api/auth/register').send(body);
  return res.body.data as { token: string; user: { id: string } };
};

beforeAll(async () => {
  await prisma.apiRequestLog.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.rateLimitPolicy.deleteMany();
  await prisma.apiProject.deleteMany();
  await prisma.user.deleteMany();

  adminToken = (await register({ name: 'Req Admin', email: 'req-admin@test.local', password: 'Password123!', role: 'ADMIN' })).token;
  ownerToken = (await register({ name: 'Req Owner', email: 'req-owner@test.local', password: 'Password123!' })).token;

  const first = await request
    .post('/api/projects')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Requests Project' });
  projectId = first.body.data.project.id;

  const second = await request
    .post('/api/projects')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Other Requests Project' });
  otherProjectId = second.body.data.project.id;

  await prisma.apiRequestLog.createMany({
    data: [
      {
        requestId: 'req-alpha',
        projectId,
        method: 'GET',
        path: '/demo-api/products',
        statusCode: 200,
        responseTimeMs: 12,
      },
      {
        requestId: 'req-beta',
        projectId,
        method: 'GET',
        path: '/demo-api/products/1',
        statusCode: 404,
        responseTimeMs: 9,
      },
      {
        requestId: 'req-gamma',
        projectId: otherProjectId,
        method: 'POST',
        path: '/demo-api/orders',
        statusCode: 500,
        responseTimeMs: 40,
      },
    ],
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/admin/requests', () => {
  it('lists the recent requests instead of answering with analytics', async () => {
    const res = await request
      .get('/api/admin/requests')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.requests)).toBe(true);
    expect(res.body.data.requests).toHaveLength(3);
    expect(res.body.data.requests[0].requestId).toBeDefined();
    expect(res.body.data.requests[0].project.name).toBeDefined();
    expect(res.body.pagination.total).toBe(3);
    // The analytics shape must not come back from this route.
    expect(res.body.data.totalRequests).toBeUndefined();
  });

  it('filters by project and by status', async () => {
    const byProject = await request
      .get(`/api/admin/requests?projectId=${projectId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(byProject.body.data.requests).toHaveLength(2);

    const byStatus = await request
      .get('/api/admin/requests?status=500')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(byStatus.body.data.requests).toHaveLength(1);
    expect(byStatus.body.data.requests[0].requestId).toBe('req-gamma');
  });

  it('paginates and caps the page size', async () => {
    const page = await request
      .get('/api/admin/requests?page=2&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(page.status).toBe(200);
    expect(page.body.data.requests).toHaveLength(1);
    expect(page.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });

    const huge = await request
      .get('/api/admin/requests?limit=9999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(huge.body.pagination.limit).toBe(200);
  });

  it('refuses a status that is not an HTTP code and a non-admin caller', async () => {
    const badStatus = await request
      .get('/api/admin/requests?status=banana')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badStatus.status).toBe(400);

    const asOwner = await request
      .get('/api/admin/requests')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(asOwner.status).toBe(403);
  });
});
