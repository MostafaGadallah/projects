import supertest from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';

const app = createApp();
const request = supertest(app);

jest.setTimeout(30000);

let token = '';
let projectId = '';
let secretKey = '';

beforeAll(async () => {
  await prisma.apiRequestLog.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.rateLimitPolicy.deleteMany();
  await prisma.apiProject.deleteMany();
  await prisma.user.deleteMany();

  const reg = await request
    .post('/api/auth/register')
    .send({ name: 'Policy Dev', email: 'policy-dev@test.local', password: 'Password123!' });
  token = reg.body.data.token;

  const project = await request
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Policy Project' });
  projectId = project.body.data.project.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

const setPolicy = (requestsPerWindow: number, windowSeconds: number) =>
  request
    .put(`/api/projects/${projectId}/rate-limit`)
    .set('Authorization', `Bearer ${token}`)
    .send({ requestsPerWindow, windowSeconds, enabled: true });

const hit = () => request.get(`/gateway/${projectId}/demo-api/products`).set('X-API-Key', secretKey);

describe('rate limit policy changes', () => {
  it('starts a fresh window when the window is shortened', async () => {
    expect((await setPolicy(2, 3600)).status).toBe(200);

    const keyRes = await request
      .post(`/api/projects/${projectId}/keys`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Policy Key' });
    secretKey = keyRes.body.data.secretKey;

    // Spend the allowance of the hour-long window.
    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(429);

    // Two per second instead of two per hour. The old counter must not keep the
    // client blocked for the rest of the hour it was started under.
    expect((await setPolicy(2, 1)).status).toBe(200);
    expect((await hit()).status).toBe(200);
  });

  it('enforces the shortened window', async () => {
    await new Promise((resolve) => setTimeout(resolve, 1100));

    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(200);
    const blocked = await hit();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('does not hand out a second allowance when the window boundary passes', async () => {
    await new Promise((resolve) => setTimeout(resolve, 2100));
    expect((await setPolicy(2, 2)).status).toBe(200);

    // One request now, one near the end of the two seconds.
    expect((await hit()).status).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 1900));
    expect((await hit()).status).toBe(200);

    // Past the two-second mark. A counter that reset at a fixed boundary hands
    // out two more here; a window that slides still counts the hit from a
    // moment ago, so only one of these two gets through.
    await new Promise((resolve) => setTimeout(resolve, 200));
    const first = await hit();
    const second = await hit();

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
  });

  it('keeps a raised limit inside the same window', async () => {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await setPolicy(3, 1);

    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(429);
  });
});
