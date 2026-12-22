import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createRateLimiter } from '../src/middleware/rateLimit.middleware';
import { errorHandler } from '../src/middleware/error.middleware';
import { notFoundHandler } from '../src/middleware/notFound.middleware';

/** A throwaway app around one limiter, so the window can be tiny. */
function appWithLimiter(max: number, windowMs = 60_000) {
  const probe = express();
  // Mirrors src/app.ts: no proxy hops are trusted unless TRUST_PROXY says so.
  probe.set('trust proxy', 0);
  probe.use(express.json());
  probe.post('/limited', createRateLimiter({ windowMs, max }), (_req, res) => {
    res.status(200).json({ success: true });
  });
  probe.use(notFoundHandler);
  probe.use(errorHandler);
  return probe;
}

describe('the analysis rate limiter', () => {
  it('allows up to the limit, then answers 429 with Retry-After', async () => {
    const probe = appWithLimiter(2);

    const first = await request(probe).post('/limited');
    const second = await request(probe).post('/limited');
    const third = await request(probe).post('/limited');

    expect(first.status).toBe(200);
    expect(first.headers['x-ratelimit-limit']).toBe('2');
    expect(first.headers['x-ratelimit-remaining']).toBe('1');
    expect(second.status).toBe(200);
    expect(second.headers['x-ratelimit-remaining']).toBe('0');

    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(Number(third.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('does not hand out a fresh bucket for a forged X-Forwarded-For', async () => {
    const probe = appWithLimiter(1);

    const first = await request(probe).post('/limited').set('X-Forwarded-For', '203.0.113.10');
    expect(first.status).toBe(200);

    // The old limiter keyed on the header, so every one of these was a new
    // caller and the limit never applied.
    const second = await request(probe).post('/limited').set('X-Forwarded-For', '198.51.100.7');
    expect(second.status).toBe(429);
  });

  it('starts a fresh window once the old one expires', async () => {
    const probe = appWithLimiter(1, 120);

    expect((await request(probe).post('/limited')).status).toBe(200);
    expect((await request(probe).post('/limited')).status).toBe(429);

    await new Promise((resolve) => setTimeout(resolve, 200));

    expect((await request(probe).post('/limited')).status).toBe(200);
  });
});
