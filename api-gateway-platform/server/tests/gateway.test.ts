import supertest from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';

const app = createApp();
const request = supertest(app);

jest.setTimeout(30000);

describe('Developer API Gateway Platform - Integration Test Suite', () => {
  let adminToken: string;
  let devAToken: string;
  let devBToken: string;
  let devAUserId: string;
  let devBUserId: string;

  let projectAId: string;
  let projectBId: string;

  let keyASecret: string;
  let keyAId: string;
  let keyBSecret: string;
  let keyBId: string;

  beforeAll(async () => {
    // Clean test database tables
    await prisma.apiRequestLog.deleteMany();
    await prisma.apiKey.deleteMany();
    await prisma.rateLimitPolicy.deleteMany();
    await prisma.apiProject.deleteMany();
    await prisma.user.deleteMany();
    await prisma.demoProduct.deleteMany();
    await prisma.demoUser.deleteMany();
    await prisma.demoOrder.deleteMany();

    // Create demo product for upstream proxy testing
    await prisma.demoProduct.create({
      data: {
        name: 'Test Sensor',
        description: 'Gateway test sensor',
        price: 19.99,
        category: 'Test',
        stock: 50,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ==========================================
  // 1. AUTHENTICATION TESTS
  // ==========================================
  describe('1. Authentication System', () => {
    test('Scenario 1: Register Admin User', async () => {
      const res = await request.post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@test.local',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('ADMIN');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      adminToken = res.body.data.token;
    });

    test('Scenario 2: Register Developer A', async () => {
      const res = await request.post('/api/auth/register').send({
        name: 'Developer Alice',
        email: 'alice@test.local',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('DEVELOPER');
      devAToken = res.body.data.token;
      devAUserId = res.body.data.user.id;
    });

    test('Scenario 3: Register Developer B', async () => {
      const res = await request.post('/api/auth/register').send({
        name: 'Developer Bob',
        email: 'bob@test.local',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      devBToken = res.body.data.token;
      devBUserId = res.body.data.user.id;
    });

    test('Scenario 4: Reject Duplicate Registration Email', async () => {
      const res = await request.post('/api/auth/register').send({
        name: 'Duplicate Alice',
        email: 'alice@test.local',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    test('Scenario 5: Login with Valid Credentials', async () => {
      const res = await request.post('/api/auth/login').send({
        email: 'alice@test.local',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    test('Scenario 6: Reject Login with Invalid Password', async () => {
      const res = await request.post('/api/auth/login').send({
        email: 'alice@test.local',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    test('Scenario 7: Fetch Profile GET /api/auth/me', async () => {
      const res = await request
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('alice@test.local');
    });
  });

  // ==========================================
  // 2. PROJECT MANAGEMENT & ISOLATION TESTS
  // ==========================================
  describe('2. ApiProject Management & Multi-Tenant Isolation', () => {
    test('Scenario 8: Developer A Creates Project A', async () => {
      const res = await request
        .post('/api/projects')
        .set('Authorization', `Bearer ${devAToken}`)
        .send({
          name: 'Project Alpha',
          description: 'Alice primary weather project',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.project.name).toBe('Project Alpha');
      expect(res.body.data.project.rateLimitPolicy).toBeDefined();
      projectAId = res.body.data.project.id;
    });

    test('Scenario 9: Developer B Creates Project B', async () => {
      const res = await request
        .post('/api/projects')
        .set('Authorization', `Bearer ${devBToken}`)
        .send({
          name: 'Project Beta',
          description: 'Bob analytics project',
        });

      expect(res.status).toBe(201);
      projectBId = res.body.data.project.id;
    });

    test('Scenario 10: Developer A Lists Projects (Sees only own projects)', async () => {
      const res = await request
        .get('/api/projects')
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.projects.length).toBe(1);
      expect(res.body.data.projects[0].id).toBe(projectAId);
    });

    test('Scenario 11: Developer B Cannot Access Project A (403 Forbidden)', async () => {
      const res = await request
        .get(`/api/projects/${projectAId}`)
        .set('Authorization', `Bearer ${devBToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ACCESS_DENIED');
    });

    test('Scenario 12: Developer A Updates Project A Details', async () => {
      const res = await request
        .patch(`/api/projects/${projectAId}`)
        .set('Authorization', `Bearer ${devAToken}`)
        .send({ description: 'Updated description' });

      expect(res.status).toBe(200);
      expect(res.body.data.project.description).toBe('Updated description');
    });
  });

  // ==========================================
  // 3. API KEY LIFECYCLE & SECURITY TESTS
  // ==========================================
  describe('3. API Key Management & Security', () => {
    test('Scenario 13: Developer A Generates API Key (Secret returned ONLY once)', async () => {
      const res = await request
        .post(`/api/projects/${projectAId}/keys`)
        .set('Authorization', `Bearer ${devAToken}`)
        .send({ name: 'Mobile App Key' });

      expect(res.status).toBe(201);
      expect(res.body.data.secretKey).toBeDefined();
      expect(res.body.data.secretKey.startsWith('sk_live_')).toBe(true);
      expect(res.body.data.apiKey.keyHash).toBeUndefined(); // Hash is hidden

      keyASecret = res.body.data.secretKey;
      keyAId = res.body.data.apiKey.id;
    });

    test('Scenario 14: Developer B Generates API Key for Project B', async () => {
      const res = await request
        .post(`/api/projects/${projectBId}/keys`)
        .set('Authorization', `Bearer ${devBToken}`)
        .send({ name: 'Backend Key' });

      expect(res.status).toBe(201);
      keyBSecret = res.body.data.secretKey;
      keyBId = res.body.data.apiKey.id;
    });

    test('Scenario 15: List Keys NEVER Hides Secrets & Returns Prefixes Only', async () => {
      const res = await request
        .get(`/api/projects/${projectAId}/keys`)
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.keys.length).toBe(1);
      expect(res.body.data.keys[0].keyPrefix).toBeDefined();
      expect((res.body.data.keys[0] as any).secretKey).toBeUndefined();
      expect((res.body.data.keys[0] as any).keyHash).toBeUndefined();
    });

    test('Scenario 16: Developer B Cannot List Project A Keys', async () => {
      const res = await request
        .get(`/api/projects/${projectAId}/keys`)
        .set('Authorization', `Bearer ${devBToken}`);

      expect(res.status).toBe(403);
    });
  });

  // ==========================================
  // 4. API GATEWAY ROUTING & AUTHENTICATION TESTS
  // ==========================================
  describe('4. API Gateway Execution & Routing', () => {
    test('Scenario 17: Gateway Request WITH Valid API Key Proxies Demo API', async () => {
      const res = await request
        .get(`/gateway/${projectAId}/demo-api/products`)
        .set('X-API-Key', keyASecret);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.headers['x-request-id']).toBeDefined();
      expect(res.headers['x-ratelimit-limit']).toBeDefined();
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    test('Scenario 18: Gateway Request WITHOUT X-API-Key Returns 401 Unauthorized', async () => {
      const res = await request.get(`/gateway/${projectAId}/demo-api/products`);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('MISSING_API_KEY');
    });

    test('Scenario 19: Gateway Request WITH Invalid API Key Returns 401 Unauthorized', async () => {
      const res = await request
        .get(`/gateway/${projectAId}/demo-api/products`)
        .set('X-API-Key', 'sk_live_invalid_key_for_this_test');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_API_KEY');
    });

    test('Scenario 20: Cross-Project Mismatch (Key A used on Project B) Returns 403 Forbidden', async () => {
      const res = await request
        .get(`/gateway/${projectBId}/demo-api/products`)
        .set('X-API-Key', keyASecret);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('PROJECT_MISMATCH');
    });

    test('Scenario 21: Gateway POST Request Proxies Upstream Creation', async () => {
      const res = await request
        .post(`/gateway/${projectAId}/demo-api/products`)
        .set('X-API-Key', keyASecret)
        .send({
          name: 'Gateway Thermometer',
          price: 45.0,
          category: 'IoT',
          stock: 20,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Gateway Thermometer');
    });
  });

  // ==========================================
  // 5. RATE LIMITING TESTS
  // ==========================================
  describe('5. Rate Limiting System', () => {
    let rlKeySecret: string;

    test('Scenario 22: Configure Low Rate Limit (3 req / 60s) & Generate Fresh Key', async () => {
      const policyRes = await request
        .put(`/api/projects/${projectAId}/rate-limit`)
        .set('Authorization', `Bearer ${devAToken}`)
        .send({
          requestsPerWindow: 3,
          windowSeconds: 60,
          enabled: true,
        });

      expect(policyRes.status).toBe(200);
      expect(policyRes.body.data.policy.requestsPerWindow).toBe(3);

      const keyRes = await request
        .post(`/api/projects/${projectAId}/keys`)
        .set('Authorization', `Bearer ${devAToken}`)
        .send({ name: 'RateLimit Test Key' });

      expect(keyRes.status).toBe(201);
      rlKeySecret = keyRes.body.data.secretKey;
    });

    test('Scenario 23: Enforce Rate Limiting & Return 429 Too Many Requests', async () => {
      // Make 3 allowed requests first
      for (let i = 0; i < 3; i++) {
        const res = await request
          .get(`/gateway/${projectAId}/demo-api/products`)
          .set('X-API-Key', rlKeySecret);

        expect(res.status).toBe(200);
        expect(Number(res.headers['x-ratelimit-remaining'])).toBe(2 - i);
      }

      // 4th request MUST fail with 429
      const blockedRes = await request
        .get(`/gateway/${projectAId}/demo-api/products`)
        .set('X-API-Key', rlKeySecret);

      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.success).toBe(false);
      expect(blockedRes.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
      expect(blockedRes.headers['x-ratelimit-remaining']).toBe('0');
    });

    test('Scenario 24: Rate Limit Isolation (Key B on Project B is unaffected)', async () => {
      const res = await request
        .get(`/gateway/${projectBId}/demo-api/products`)
        .set('X-API-Key', keyBSecret);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ==========================================
  // 6. REQUEST LOGGING & USAGE ANALYTICS TESTS
  // ==========================================
  describe('6. Request Logging & Usage Metering', () => {
    test('Scenario 25: Query Request Logs GET /api/projects/:id/logs', async () => {
      const res = await request
        .get(`/api/projects/${projectAId}/logs`)
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.logs.length).toBeGreaterThan(0);
      expect(res.body.data.logs[0].requestId).toBeDefined();
    });

    test('Scenario 26: Query Analytics Summary GET /api/projects/:id/usage', async () => {
      const res = await request
        .get(`/api/projects/${projectAId}/usage`)
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalRequests).toBeGreaterThan(0);
      expect(res.body.data.rateLimitedRequests).toBeGreaterThanOrEqual(1);
      expect(res.body.data.averageLatencyMs).toBeGreaterThanOrEqual(0);
    });
  });

  // ==========================================
  // 7. KEY REVOCATION & DISABLED STATE TESTS
  // ==========================================
  describe('7. Key Revocation & Disabled States', () => {
    test('Scenario 27: Revoke API Key A', async () => {
      const res = await request
        .post(`/api/keys/${keyAId}/revoke`)
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.key.status).toBe('REVOKED');
    });

    test('Scenario 28: Revoked Key Request Rejected at Gateway (401)', async () => {
      const res = await request
        .get(`/gateway/${projectAId}/demo-api/products`)
        .set('X-API-Key', keyASecret);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('KEY_REVOKED');
    });

    test('Scenario 29: Disabled Project Rejects Requests at Gateway (403)', async () => {
      // Create new key for Project B
      const keyRes = await request
        .post(`/api/projects/${projectBId}/keys`)
        .set('Authorization', `Bearer ${devBToken}`)
        .send({ name: 'Active Key' });

      const newKeySecret = keyRes.body.data.secretKey;

      // Disable Project B
      await request
        .patch(`/api/projects/${projectBId}`)
        .set('Authorization', `Bearer ${devBToken}`)
        .send({ status: 'DISABLED' });

      // Gateway request must return 403
      const gatewayRes = await request
        .get(`/gateway/${projectBId}/demo-api/products`)
        .set('X-API-Key', newKeySecret);

      expect(gatewayRes.status).toBe(403);
      expect(gatewayRes.body.error.code).toBe('PROJECT_DISABLED');
    });
  });

  // ==========================================
  // 8. ADMIN RBAC & GLOBAL SYSTEM OVERVIEW TESTS
  // ==========================================
  describe('8. Admin System Overview & RBAC', () => {
    test('Scenario 30: Developer User Cannot Access Admin Users Endpoint (403)', async () => {
      const res = await request
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${devAToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    test('Scenario 31: Admin Accesses GET /api/admin/users', async () => {
      const res = await request
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users.length).toBeGreaterThanOrEqual(3);
    });

    test('Scenario 32: Admin Accesses GET /api/admin/analytics', async () => {
      const res = await request
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalRequests).toBeGreaterThan(0);
    });
  });
});
