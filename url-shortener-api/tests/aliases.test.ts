import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.shortLink.deleteMany();
});

describe('custom aliases', () => {
  it('uses the alias as the code and redirects on it', async () => {
    const res = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://example.com/notes/week-3', alias: 'week-3-notes' });

    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe('week-3-notes');
    expect(res.body.data.shortUrl.endsWith('/week-3-notes')).toBe(true);

    const redirect = await request(app).get('/week-3-notes').redirects(0);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.location).toBe('https://example.com/notes/week-3');
  });

  it('refuses an alias that is already taken', async () => {
    await request(app).post('/api/links').send({ targetUrl: 'https://example.com/first', alias: 'lecture' });

    const second = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://example.com/second', alias: 'lecture' });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALIAS_TAKEN');
  });

  it('refuses an alias that is too short, too long, or has other characters', async () => {
    const tooShort = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/a', alias: 'ab' });
    expect(tooShort.status).toBe(400);
    expect(tooShort.body.error.code).toBe('INVALID_ALIAS');

    const tooLong = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://example.com/b', alias: 'a'.repeat(33) });
    expect(tooLong.status).toBe(400);

    const badChars = await request(app)
      .post('/api/links')
      .send({ targetUrl: 'https://example.com/c', alias: 'my link!' });
    expect(badChars.status).toBe(400);
    expect(badChars.body.error.code).toBe('INVALID_ALIAS');
  });

  it('refuses an alias that collides with a real route', async () => {
    for (const reserved of ['api', 'auth', 'links', 'health', 'API']) {
      const res = await request(app)
        .post('/api/links')
        .send({ targetUrl: 'https://example.com/reserved', alias: reserved });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_ALIAS');
    }
  });

  it('still hands out a random code when no alias is given', async () => {
    const res = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/random' });
    expect(res.status).toBe(201);
    expect(res.body.data.code).toMatch(/^[a-zA-Z0-9]{7}$/);
  });

  it('refuses an alias that is not a string', async () => {
    const res = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/d', alias: 42 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
