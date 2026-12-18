import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';

let ownerToken = '';
let otherToken = '';

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function signUp(email: string) {
  const res = await request(app).post('/api/auth/register').send({ email, password: 'secret123' });
  expect(res.status).toBe(201);
  return res.body.data.token as string;
}

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.shortLink.deleteMany();
  await prisma.user.deleteMany();
  ownerToken = await signUp('owner@example.com');
  otherToken = await signUp('other@example.com');
});

describe('accounts', () => {
  it('registers, returns a token, and never returns the password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'new@example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe('new@example.com');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('refuses a duplicate email, whatever the letter case', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'OWNER@example.com', password: 'secret123' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('refuses a short password and a malformed email', async () => {
    const short = await request(app).post('/api/auth/register').send({ email: 'x@example.com', password: 'short' });
    expect(short.status).toBe(400);
    expect(short.body.error.code).toBe('VALIDATION_ERROR');

    const bad = await request(app).post('/api/auth/register').send({ email: 'not-an-email', password: 'secret123' });
    expect(bad.status).toBe(400);
  });

  it('logs in, and answers the same way for a wrong password and an unknown address', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'owner@example.com', password: 'secret123' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toEqual(expect.any(String));

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'owner@example.com', password: 'not-the-password' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');

    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'secret123' });
    expect(unknown.status).toBe(401);
    expect(unknown.body.error.message).toBe(wrongPassword.body.error.message);
  });

  it('answers /auth/me only with a valid token', async () => {
    const me = await request(app).get('/api/auth/me').set(auth(ownerToken));
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('owner@example.com');

    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth('not-a-jwt'))).status).toBe(401);
  });
});

describe('owning a link', () => {
  it('lists a signed-in link under /links/mine and not an anonymous one', async () => {
    const owned = await request(app)
      .post('/api/links')
      .set(auth(ownerToken))
      .send({ targetUrl: 'https://example.com/mine' });
    expect(owned.status).toBe(201);

    await request(app).post('/api/links').send({ targetUrl: 'https://example.com/anonymous' });

    const mine = await request(app).get('/api/links/mine').set(auth(ownerToken));
    expect(mine.status).toBe(200);
    expect(mine.body.data.total).toBe(1);
    expect(mine.body.data.items[0].code).toBe(owned.body.data.code);

    const others = await request(app).get('/api/links/mine').set(auth(otherToken));
    expect(others.body.data.total).toBe(0);

    expect((await request(app).get('/api/links/mine')).status).toBe(401);

    // The public gallery is the anonymous links only: a signed-in link stays
    // with its owner.
    const gallery = await request(app).get('/api/links');
    expect(gallery.body.data.total).toBe(1);
    expect(gallery.body.data.items[0].targetUrl).toBe('https://example.com/anonymous');
  });

  it('keeps the owner id out of a public link response', async () => {
    const created = await request(app)
      .post('/api/links')
      .set(auth(ownerToken))
      .send({ targetUrl: 'https://example.com/private-owner' });

    expect(created.body.data).not.toHaveProperty('userId');

    const fetched = await request(app).get(`/api/links/${created.body.data.code}`);
    expect(fetched.body.data).not.toHaveProperty('userId');
  });

  it('refuses a broken token instead of quietly creating an anonymous link', async () => {
    const res = await request(app)
      .post('/api/links')
      .set(auth('garbage'))
      .send({ targetUrl: 'https://example.com/typo' });
    expect(res.status).toBe(401);
    expect(await prisma.shortLink.count()).toBe(0);
  });

  it('deletes your own link and then answers 404 for it', async () => {
    const created = await request(app)
      .post('/api/links')
      .set(auth(ownerToken))
      .send({ targetUrl: 'https://example.com/to-delete' });
    const code = created.body.data.code as string;

    const removed = await request(app).delete(`/api/links/${code}`).set(auth(ownerToken));
    expect(removed.status).toBe(200);
    expect(removed.body.data.deleted).toBe(true);

    expect((await request(app).get(`/api/links/${code}`)).status).toBe(404);
  });

  it('refuses deleting someone else link, or an anonymous one', async () => {
    const owned = await request(app)
      .post('/api/links')
      .set(auth(ownerToken))
      .send({ targetUrl: 'https://example.com/not-yours' });
    const anonymous = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/no-account' });

    const stolen = await request(app).delete(`/api/links/${owned.body.data.code}`).set(auth(otherToken));
    expect(stolen.status).toBe(403);

    const anonymousDelete = await request(app)
      .delete(`/api/links/${anonymous.body.data.code}`)
      .set(auth(ownerToken));
    expect(anonymousDelete.status).toBe(403);

    const noToken = await request(app).delete(`/api/links/${owned.body.data.code}`);
    expect(noToken.status).toBe(401);

    expect(await prisma.shortLink.count()).toBe(2);
  });

  it('still redirects an owned link for anyone who follows it', async () => {
    const created = await request(app)
      .post('/api/links')
      .set(auth(ownerToken))
      .send({ targetUrl: 'https://example.com/public-target' });

    const res = await request(app).get(`/${created.body.data.code}`).redirects(0);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://example.com/public-target');
  });
});
