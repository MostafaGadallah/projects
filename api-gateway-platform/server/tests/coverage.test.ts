import supertest from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';

const app = createApp();
const request = supertest(app);

jest.setTimeout(30000);

let adminToken: string;
let ownerToken: string;
let otherToken: string;
let otherUserId: string;
let projectId: string;
let keySecret: string;
let keyId: string;

const register = async (body: Record<string, unknown>) => {
  const res = await request.post('/api/auth/register').send(body);
  expect(res.status).toBe(201);
  return res.body.data as { token: string; user: { id: string } };
};

beforeAll(async () => {
  await prisma.apiRequestLog.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.rateLimitPolicy.deleteMany();
  await prisma.apiProject.deleteMany();
  await prisma.user.deleteMany();
  await prisma.demoProduct.deleteMany();

  await prisma.demoProduct.create({
    data: { name: 'Coverage Sensor', description: 'Fixture for the coverage suite', price: 12.5, category: 'Test', stock: 5 },
  });

  adminToken = (await register({ name: 'Coverage Admin', email: 'cov-admin@test.local', password: 'Password123!', role: 'ADMIN' })).token;
  ownerToken = (await register({ name: 'Coverage Owner', email: 'cov-owner@test.local', password: 'Password123!' })).token;
  const other = await register({ name: 'Coverage Other', email: 'cov-other@test.local', password: 'Password123!' });
  otherToken = other.token;
  otherUserId = other.user.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('project ownership', () => {
  test('the owner creates a project', async () => {
    const res = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Project', description: 'Project for the coverage suite' });

    expect(res.status).toBe(201);
    projectId = res.body.data.project.id;
  });

  test('a one-character project name is rejected', async () => {
    const res = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'X' });
    expect([400, 422]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  test('another developer cannot update or delete it', async () => {
    const update = await request
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ name: 'Hijacked Project' });
    expect(update.status).toBe(403);

    const remove = await request.delete(`/api/projects/${projectId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(remove.status).toBe(403);
  });

  test('an admin sees the project in the admin listing', async () => {
    const res = await request.get('/api/admin/projects').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.projects.some((p: { id: string }) => p.id === projectId)).toBe(true);
  });
});

describe('rate limit policy', () => {
  test('a policy can be written and read back', async () => {
    const written = await request
      .put(`/api/projects/${projectId}/rate-limit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ requestsPerWindow: 7, windowSeconds: 45, enabled: true });
    expect(written.status).toBe(200);
    expect(written.body.data.policy.requestsPerWindow).toBe(7);

    const read = await request.get(`/api/projects/${projectId}/rate-limit`).set('Authorization', `Bearer ${ownerToken}`);
    expect(read.status).toBe(200);
    expect(read.body.data.policy.windowSeconds).toBe(45);
  });

  test('a zero window is rejected', async () => {
    const res = await request
      .put(`/api/projects/${projectId}/rate-limit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ requestsPerWindow: 10, windowSeconds: 0 });
    expect([400, 422]).toContain(res.status);
  });
});

describe('api keys and the gateway', () => {
  test('a key is created and proxies a request', async () => {
    const created = await request
      .post(`/api/projects/${projectId}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Key' });
    expect(created.status).toBe(201);
    keySecret = created.body.data.secretKey;
    keyId = created.body.data.apiKey.id;

    const proxied = await request.get(`/gateway/${projectId}/demo-api/products`).set('X-API-Key', keySecret);
    expect(proxied.status).toBe(200);
  });

  test('the listing shows the prefix and never the secret', async () => {
    const res = await request.get(`/api/projects/${projectId}/keys`).set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    const keys = res.body.data.keys;
    expect(keys.length).toBeGreaterThan(0);
    expect(JSON.stringify(keys)).not.toContain(keySecret);
  });

  test('deleting the key stops it working at the gateway', async () => {
    const removed = await request.delete(`/api/keys/${keyId}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(removed.status).toBe(200);

    const refused = await request.get(`/gateway/${projectId}/demo-api/products`).set('X-API-Key', keySecret);
    expect(refused.status).toBe(401);
  });

  test('a disabled project refuses a fresh key', async () => {
    const fresh = await request
      .post(`/api/projects/${projectId}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Key Two' });
    const freshSecret = fresh.body.data.secretKey;

    await request
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'DISABLED' });

    const refused = await request.get(`/gateway/${projectId}/demo-api/products`).set('X-API-Key', freshSecret);
    expect(refused.status).toBe(403);
  });

  test('the owner deletes the project and it is gone', async () => {
    const removed = await request.delete(`/api/projects/${projectId}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(removed.status).toBe(200);

    const read = await request.get(`/api/projects/${projectId}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(read.status).toBe(404);
  });
});

describe('accounts and access', () => {
  test('an admin suspends a developer and the suspension blocks the login', async () => {
    const suspended = await request
      .patch(`/api/admin/users/${otherUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' });
    expect(suspended.status).toBe(200);

    const login = await request.post('/api/auth/login').send({ email: 'cov-other@test.local', password: 'Password123!' });
    expect([401, 403]).toContain(login.status);

    const restored = await request
      .patch(`/api/admin/users/${otherUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' });
    expect(restored.status).toBe(200);

    const again = await request.post('/api/auth/login').send({ email: 'cov-other@test.local', password: 'Password123!' });
    expect(again.status).toBe(200);
  });

  test('the profile endpoint needs a valid token', async () => {
    const anonymous = await request.get('/api/auth/me');
    expect(anonymous.status).toBe(401);

    const garbage = await request.get('/api/auth/me').set('Authorization', 'Bearer not-a-token');
    expect(garbage.status).toBe(401);

    const real = await request.get('/api/auth/me').set('Authorization', `Bearer ${ownerToken}`);
    expect(real.status).toBe(200);
    expect(real.body.data.user.email).toBe('cov-owner@test.local');
  });
});
