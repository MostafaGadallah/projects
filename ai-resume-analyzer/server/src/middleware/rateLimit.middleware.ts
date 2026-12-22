import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/apiError';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

/**
 * A fixed-window counter held in memory, keyed on the address Express resolved
 * for the request.
 *
 * It deliberately does not read `X-Forwarded-For` itself: that header is
 * whatever the client typed, so trusting it here let one caller pose as a
 * thousand. When the app really sits behind a proxy, `TRUST_PROXY` tells Express
 * how many hops to believe and `req.ip` follows it.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const { windowMs, max } = options;
  const message = options.message ?? 'Too many requests. Please try again later.';
  const store = new Map<string, RateLimitRecord>();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      if (now >= record.resetTime) store.delete(key);
    }
  }, Math.max(windowMs, 60_000));
  if (typeof sweep.unref === 'function') sweep.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const now = Date.now();
    const record = store.get(key);

    if (!record || now >= record.resetTime) {
      store.set(key, { count: 1, resetTime: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(max - 1));
      next();
      return;
    }

    if (record.count >= max) {
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(Math.ceil((record.resetTime - now) / 1000)));
      next(new ApiError(429, 'TOO_MANY_REQUESTS', message));
      return;
    }

    record.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(max - record.count));
    next();
  };
}

export const analysisRateLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: 'Too many resume analysis requests from this address. Please try again in a few minutes.',
});
