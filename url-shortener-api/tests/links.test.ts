import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health', () => {
  it('reports the service as healthy', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBeDefined();
  });
});

describe('creating short links', () => {
  beforeEach(async () => {
    await prisma.shortLink.deleteMany();
  });

  it('creates a link with a seven character code', async () => {
    const res = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/some/long/path?x=1' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.code).toMatch(/^[a-zA-Z0-9]{7}$/);
    expect(res.body.data.targetUrl).toBe('https://example.com/some/long/path?x=1');
    expect(res.body.data.shortUrl.endsWith(`/${res.body.data.code}`)).toBe(true);
    expect(res.body.data.clicks).toBe(0);
  });

  it('rejects a relative or malformed url', async () => {
    const relative = await request(app).post('/api/links').send({ targetUrl: '/not-a-url' });
    expect(relative.status).toBe(400);
    expect(relative.body.error.code).toBe('INVALID_URL');

    const nonsense = await request(app).post('/api/links').send({ targetUrl: 'not a url at all' });
    expect(nonsense.status).toBe(400);
  });

  it('rejects a non http scheme', async () => {
    const res = await request(app).post('/api/links').send({ targetUrl: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_URL');
  });

  it('rejects a missing targetUrl', async () => {
    const res = await request(app).post('/api/links').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('gives different codes to two links', async () => {
    const first = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/one' });
    const second = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/two' });
    expect(first.body.data.code).not.toBe(second.body.data.code);
  });
});

describe('resolving short links', () => {
  beforeEach(async () => {
    await prisma.shortLink.deleteMany();
  });

  it('redirects to the target and counts the visit', async () => {
    const created = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/landing' });
    const code = created.body.data.code;

    const redirect = await request(app).get(`/${code}`);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.location).toBe('https://example.com/landing');

    const after = await request(app).get(`/api/links/${code}`);
    expect(after.status).toBe(200);
    expect(after.body.data.clicks).toBe(1);
    expect(after.body.data.lastAccessedAt).toBeTruthy();
  });

  it('counts every visit', async () => {
    const created = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/again' });
    const code = created.body.data.code;

    await request(app).get(`/${code}`);
    await request(app).get(`/${code}`);
    await request(app).get(`/${code}`);

    const after = await request(app).get(`/api/links/${code}`);
    expect(after.body.data.clicks).toBe(3);
  });

  it('answers 404 for an unknown code, both on the redirect and on the API', async () => {
    const redirect = await request(app).get('/zzzzzzz');
    expect(redirect.status).toBe(404);

    const api = await request(app).get('/api/links/zzzzzzz');
    expect(api.status).toBe(404);
    expect(api.body.error.code).toBe('LINK_NOT_FOUND');
  });

  it('lists the newest links first with a total', async () => {
    await request(app).post('/api/links').send({ targetUrl: 'https://example.com/first' });
    await request(app).post('/api/links').send({ targetUrl: 'https://example.com/second' });

    const res = await request(app).get('/api/links');
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(2);
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.data.items[0].targetUrl).toBe('https://example.com/second');
  });
});

describe('unknown routes', () => {
  it('answers 404 with the shared error shape', async () => {
    const res = await request(app).get('/api/definitely-not-here');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('what counts as a click', () => {
  it('does not count a HEAD request as a visit', async () => {
    const created = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://example.com/head-check' });
    const code = created.body.data.code as string;

    await request(app).head(`/${code}`).redirects(0);
    const afterHead = await request(app).get(`/api/links/${code}`);
    expect(afterHead.body.data.clicks).toBe(0);

    await request(app).get(`/${code}`).redirects(0);
    const afterGet = await request(app).get(`/api/links/${code}`);
    expect(afterGet.body.data.clicks).toBe(1);
  });
});

describe('urls with credentials', () => {
  it('refuses a target with a username or password in it', async () => {
    const withBoth = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://user:secret@example.com/private' });
    expect(withBoth.status).toBe(400);
    expect(withBoth.body.error.code).toBe('INVALID_URL');

    const withUser = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://user@example.com/private' });
    expect(withUser.status).toBe(400);
  });
});
