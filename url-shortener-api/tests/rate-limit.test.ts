import { describe, it, expect, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { createRateLimiter } from '../src/middleware/rateLimit.middleware';
import { errorHandler } from '../src/middleware/error.middleware';
import { notFoundHandler } from '../src/middleware/notFound.middleware';

afterAll(async () => {
  await prisma.$disconnect();
});

/** A throwaway app around one limiter, so the window can be tiny. */
function appWithLimiter(max: number, windowMs = 60_000) {
  const probe = express();
  probe.use(express.json());
  probe.post('/limited', createRateLimiter({ windowMs, max }), (_req, res) => {
    res.status(201).json({ success: true });
  });
  probe.use(notFoundHandler);
  probe.use(errorHandler);
  return probe;
}

describe('the rate limiter', () => {
  it('allows up to the limit, then answers 429 with a Retry-After', async () => {
    const probe = appWithLimiter(2);

    const first = await request(probe).post('/limited');
    const second = await request(probe).post('/limited');
    const third = await request(probe).post('/limited');

    expect(first.status).toBe(201);
    expect(first.headers['x-ratelimit-limit']).toBe('2');
    expect(first.headers['x-ratelimit-remaining']).toBe('1');
    expect(second.status).toBe(201);
    expect(second.headers['x-ratelimit-remaining']).toBe('0');

    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMITED');
    expect(Number(third.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('starts a fresh window once the old one expires', async () => {
    const probe = appWithLimiter(1, 120);

    expect((await request(probe).post('/limited')).status).toBe(201);
    expect((await request(probe).post('/limited')).status).toBe(429);

    await new Promise((resolve) => setTimeout(resolve, 200));

    expect((await request(probe).post('/limited')).status).toBe(201);
  });

  it('sends the limit headers on the real creation route', async () => {
    const res = await request(app).post('/api/links').send({ targetUrl: 'https://example.com/headers' });
    expect(res.status).toBe(201);
    expect(res.headers['x-ratelimit-limit']).toBeDefined();
    expect(res.headers['x-ratelimit-remaining']).toBeDefined();
  });

  it('sends the limit headers on sign-up too', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: `headers-${Date.now()}@example.com`, password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.headers['x-ratelimit-limit']).toBeDefined();
  });
});
