import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { getPrismaClient } from '../../src/infrastructure/database/prisma.js';
import { resetThrottle } from '../../src/modules/auth/login-throttle.js';

const app = createApp();
const prisma = getPrismaClient();

beforeEach(async () => {
  await prisma.user.deleteMany();
  resetThrottle();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const register = (body: Record<string, unknown>) => request(app).post('/api/auth/register').send(body);

const admin = { fullName: 'Gym Owner', email: 'owner@example.com', password: 'owner-password' };
const receptionist = {
  fullName: 'Front Desk',
  email: 'desk@example.com',
  password: 'desk-password',
};

async function tokenFor(email: string, password: string): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.token as string;
}

describe('POST /api/auth/register', () => {
  it('creates the first account as the admin and never returns the hash', async () => {
    const res = await register(admin);

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('ADMIN');
    expect(res.body.data.email).toBe('owner@example.com');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(JSON.stringify(res.body)).not.toContain('owner-password');
  });

  it('creates every later account as a receptionist', async () => {
    await register(admin);
    const res = await register(receptionist);

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('RECEPTIONIST');
  });

  it('refuses a caller who asks for the admin role', async () => {
    await register(admin);
    const res = await register({ ...receptionist, role: 'ADMIN' });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('refuses a second account on the same email', async () => {
    await register(admin);
    const res = await register({ ...receptionist, email: admin.email });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('refuses a short password and a malformed email', async () => {
    const short = await register({ ...admin, password: 'short' });
    expect(short.status).toBe(422);

    const bad = await register({ ...admin, email: 'not-an-email' });
    expect(bad.status).toBe(422);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token and the account for the right password', async () => {
    await register(admin);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'OWNER@example.com', password: admin.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe('owner@example.com');
  });

  it('answers the same way for a wrong password and an unknown email', async () => {
    await register(admin);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'not-the-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever-123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
  });

  it('refuses a deactivated account even with the right password', async () => {
    await register(admin);
    await prisma.user.update({ where: { email: admin.email }, data: { isActive: false } });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_INACTIVE');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the caller for a valid token and 401 without one', async () => {
    await register(admin);
    const token = await tokenFor(admin.email, admin.password);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(admin.email);

    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('TOKEN_REQUIRED');

    const garbage = await request(app).get('/api/auth/me').set('Authorization', 'Bearer nonsense');
    expect(garbage.status).toBe(401);
    expect(garbage.body.error.code).toBe('TOKEN_INVALID');
  });
});

describe('GET /api/auth/users', () => {
  it('lists accounts for an admin without their hashes', async () => {
    await register(admin);
    await register(receptionist);
    const token = await tokenFor(admin.email, admin.password);

    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('answers 403 for a receptionist', async () => {
    await register(admin);
    await register(receptionist);
    const token = await tokenFor(receptionist.email, receptionist.password);

    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ROLE_FORBIDDEN');
  });
});

describe('a token is not a free pass', () => {
  it('stops working as soon as the account is deactivated', async () => {
    await register(admin);
    const token = await tokenFor(admin.email, admin.password);

    const before = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(before.status).toBe(200);

    await prisma.user.update({ where: { email: admin.email }, data: { isActive: false } });

    const after = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(403);
    expect(after.body.error.code).toBe('ACCOUNT_INACTIVE');
  });

  it('stops working when the account is deleted', async () => {
    await register(admin);
    const token = await tokenFor(admin.email, admin.password);
    await prisma.user.delete({ where: { email: admin.email } });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('ACCOUNT_GONE');
  });

  it('picks up a role change without a new login', async () => {
    await register(admin);
    await register(receptionist);
    const token = await tokenFor(receptionist.email, receptionist.password);

    const before = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${token}`);
    expect(before.status).toBe(403);

    await prisma.user.update({ where: { email: receptionist.email }, data: { role: 'ADMIN' } });

    const after = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(200);
  });
});

describe('login throttling', () => {
  it('refuses after ten failed attempts for the same email and address', async () => {
    await register(admin);

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: admin.email, password: 'wrong-password' });
      expect(res.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    expect(blocked.body.error.details.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('lets the account back in after a successful sign-in resets the count', async () => {
    await register(admin);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app).post('/api/auth/login').send({ email: admin.email, password: 'nope-nope' });
    }

    const good = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });
    expect(good.status).toBe(200);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app).post('/api/auth/login').send({ email: admin.email, password: 'nope-nope' });
    }

    const stillAllowed = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: admin.password });
    expect(stillAllowed.status).toBe(200);
  });
});
