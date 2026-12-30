import supertest from 'supertest';
import jwt from 'jsonwebtoken';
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

describe('the last admin', () => {
  test('cannot be suspended, because nobody would be left to lift it', async () => {
    const me = await request.get('/api/auth/me').set('Authorization', `Bearer ${adminToken}`);
    expect(me.status).toBe(200);
    const adminId = me.body.data.user.id as string;

    const refused = await request
      .patch(`/api/admin/users/${adminId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' });
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('LAST_ADMIN');

    // Still able to reach the admin routes.
    const users = await request.get('/api/admin/users').set('Authorization', `Bearer ${adminToken}`);
    expect(users.status).toBe(200);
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

describe('key expiry, gateway errors and analytics', () => {
  let projectId2: string;
  let liveSecret: string;
  let liveKeyId: string;

  test('a second project is created with a key', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Project Two' });
    expect(project.status).toBe(201);
    projectId2 = project.body.data.project.id;

    const key = await request
      .post(`/api/projects/${projectId2}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Live Key' });
    expect(key.status).toBe(201);
    liveSecret = key.body.data.secretKey;
    liveKeyId = key.body.data.apiKey.id;
  });

  test('a one-character key name is rejected', async () => {
    const res = await request
      .post(`/api/projects/${projectId2}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'X' });
    expect([400, 422]).toContain(res.status);
  });

  test('an expired key is refused at the gateway', async () => {
    const working = await request.get(`/gateway/${projectId2}/demo-api/products`).set('X-API-Key', liveSecret);
    expect(working.status).toBe(200);

    await prisma.apiKey.update({ where: { id: liveKeyId }, data: { expiresAt: new Date(Date.now() - 86400000) } });

    const refused = await request.get(`/gateway/${projectId2}/demo-api/products`).set('X-API-Key', liveSecret);
    expect(refused.status).toBe(401);
  });

  test('an unmapped demo path is echoed back through the gateway', async () => {
    const fresh = await request
      .post(`/api/projects/${projectId2}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Route Key' });

    const res = await request.get(`/gateway/${projectId2}/demo-api/does-not-exist`).set('X-API-Key', fresh.body.data.secretKey);
    expect(res.status).toBe(200);
    expect(res.body.data.path).toContain('does-not-exist');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  test('a demo product that does not exist answers 404 through the gateway', async () => {
    const fresh = await request
      .post(`/api/projects/${projectId2}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Missing Product Key' });

    const res = await request
      .get(`/gateway/${projectId2}/demo-api/products/00000000-0000-4000-8000-000000000000`)
      .set('X-API-Key', fresh.body.data.secretKey);
    expect(res.status).toBe(404);
    // A miss is not a success: the body has to say so, or a client that trusts
    // `success` reads an empty product as a real one.
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toContain('not found');
  });

  test('the request log records the calls and pages them', async () => {
    const logs = await request
      .get(`/api/projects/${projectId2}/logs?page=1&limit=1`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(logs.status).toBe(200);
    expect(logs.body.data.logs.length).toBeLessThanOrEqual(1);
    expect(logs.body.data.logs.length).toBeGreaterThan(0);
  });

  test('the admin analytics endpoint answers with totals', async () => {
    const res = await request.get('/api/admin/analytics').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('a developer cannot read the global analytics', async () => {
    const res = await request.get('/api/admin/analytics').set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(403);
  });
});

describe('log filtering and usage', () => {
  test('the logs can be filtered by status code', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Project Three' });
    const projectId3 = project.body.data.project.id;

    const key = await request
      .post(`/api/projects/${projectId3}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Filter Key' });

    await request.get(`/gateway/${projectId3}/demo-api/products`).set('X-API-Key', key.body.data.secretKey);
    await request.get(`/gateway/${projectId3}/demo-api/products`).set('X-API-Key', 'sk_live_not_a_real_key');

    const failed = await request
      .get(`/api/projects/${projectId3}/logs?status=401`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(failed.status).toBe(200);
    expect(failed.body.data.logs.every((l: { statusCode: number }) => l.statusCode === 401)).toBe(true);

    const ok = await request
      .get(`/api/projects/${projectId3}/logs?status=200`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ok.body.data.logs.every((l: { statusCode: number }) => l.statusCode === 200)).toBe(true);
  });

  test('another developer cannot read those logs', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Project Four' });
    const id = project.body.data.project.id;

    const res = await request.get(`/api/projects/${id}/logs`).set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(403);
  });

  test('the usage summary answers for the owner', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Project Five' });
    const id = project.body.data.project.id;

    const res = await request.get(`/api/projects/${id}/usage`).set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('suspension takes effect on existing tokens', () => {
  test('a token issued before the suspension stops working, and works again after reactivation', async () => {
    const victim = await register({ name: 'Coverage Victim', email: 'cov-victim@test.local', password: 'Password123!' });

    const before = await request.get('/api/auth/me').set('Authorization', `Bearer ${victim.token}`);
    expect(before.status).toBe(200);

    await request
      .patch(`/api/admin/users/${victim.user.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' });

    const during = await request.get('/api/auth/me').set('Authorization', `Bearer ${victim.token}`);
    expect(during.status).toBe(403);

    await request
      .patch(`/api/admin/users/${victim.user.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' });

    const after = await request.get('/api/auth/me').set('Authorization', `Bearer ${victim.token}`);
    expect(after.status).toBe(200);
  });
});

describe('query parameter validation', () => {
  test('a non-numeric admin page answers 200 with page 1 instead of crashing', async () => {
    const res = await request.get('/api/admin/users?page=abc&limit=-3').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('a non-numeric log filter is ignored instead of crashing', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Query Project' });
    const id = project.body.data.project.id;

    const res = await request
      .get(`/api/projects/${id}/logs?status=abc&page=-1`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('user status validation', () => {
  test('a missing or unknown status is rejected with 400', async () => {
    const target = await register({ name: 'Coverage Status Target', email: 'cov-status@test.local', password: 'Password123!' });

    const missing = await request
      .patch(`/api/admin/users/${target.user.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(missing.status).toBe(400);

    const unknown = await request
      .patch(`/api/admin/users/${target.user.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'BANANA' });
    expect(unknown.status).toBe(400);

    const stillActive = await request.get('/api/auth/me').set('Authorization', `Bearer ${target.token}`);
    expect(stillActive.status).toBe(200);
  });
});

describe('rate limiting can be switched off and tokens must be ours', () => {
  test('a policy with enabled false does not limit the calls', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Unlimited' });
    const id = project.body.data.project.id;

    await request
      .put(`/api/projects/${id}/rate-limit`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ requestsPerWindow: 1, windowSeconds: 60, enabled: false });

    const key = await request
      .post(`/api/projects/${id}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Unlimited Key' });

    for (let i = 0; i < 4; i += 1) {
      const res = await request.get(`/gateway/${id}/demo-api/products`).set('X-API-Key', key.body.data.secretKey);
      expect(res.status).toBe(200);
    }
  });

  test('a token signed with another secret is rejected', async () => {
    const foreign = jwt.sign({ userId: 'someone-else', role: 'ADMIN' }, 'not-the-real-secret', { expiresIn: '1h' });

    const res = await request.get('/api/auth/me').set('Authorization', `Bearer ${foreign}`);
    expect(res.status).toBe(401);
  });
});

describe('analytics date filters', () => {
  let dateProjectId: string;

  beforeAll(async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Date Project' });
    dateProjectId = project.body.data.project.id;

    const key = await request
      .post(`/api/projects/${dateProjectId}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Date Key' });
    await request.get(`/gateway/${dateProjectId}/demo-api/products`).set('X-API-Key', key.body.data.secretKey);
  });

  test('an unreadable date on the usage summary answers 400 instead of crashing', async () => {
    const res = await request
      .get(`/api/projects/${dateProjectId}/usage?from=garbage`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('an unreadable date on the log list answers 400 too', async () => {
    const res = await request
      .get(`/api/projects/${dateProjectId}/logs?from=not-a-date`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(400);
  });

  test('real ISO dates still filter', async () => {
    const from = new Date(Date.now() - 86400000).toISOString();
    const to = new Date(Date.now() + 60000).toISOString();

    const logs = await request
      .get(`/api/projects/${dateProjectId}/logs?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(logs.status).toBe(200);
    expect(logs.body.data.logs.length).toBeGreaterThan(0);

    const summary = await request
      .get(`/api/projects/${dateProjectId}/usage?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.totalRequests).toBeGreaterThan(0);
  });
});

describe('gateway routing guards', () => {
  test('a gateway call to a project that does not exist answers 404, not a database error', async () => {
    const anonymous = await request.get('/gateway/not-a-project/demo-api/products');
    expect(anonymous.status).toBe(404);
    expect(anonymous.body.error.code).toBe('PROJECT_NOT_FOUND');

    const withKey = await request
      .get('/gateway/not-a-project/demo-api/products')
      .set('X-API-Key', 'sk_live_not_a_real_key');
    expect(withKey.status).toBe(404);
  });

  test('a real project still answers through the gateway', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Routing Project' });
    const id = project.body.data.project.id;

    const key = await request
      .post(`/api/projects/${id}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Routing Key' });

    const res = await request
      .get(`/gateway/${id}/demo-api/products`)
      .set('X-API-Key', key.body.data.secretKey);
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeDefined();
  });

  test('a demo product with an unreadable price falls back to the default instead of a 500', async () => {
    const project = await request
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Demo Input Project' });
    const id = project.body.data.project.id;

    const key = await request
      .post(`/api/projects/${id}/keys`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Coverage Demo Input Key' });

    const res = await request
      .post(`/gateway/${id}/demo-api/products`)
      .set('X-API-Key', key.body.data.secretKey)
      .send({ name: 'Coverage Demo Widget', price: 'abc', stock: 'lots' });
    expect(res.status).toBe(201);
    expect(res.body.data.price).toBe(49.99);
    expect(res.body.data.stock).toBe(100);
  });
});
