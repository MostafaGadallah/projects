import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { ApiError } from '../utils/apiError';
import type { AuthedRequest } from './auth.middleware';

interface Window {
  count: number;
  resetTime: number;
}

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

/**
 * A fixed-window counter held in memory: enough for one process, and honest
 * about it in the README. Several instances would need a shared store instead.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const windows = new Map<string, Window>();
  const { windowMs, max } = options;
  const message = options.message ?? 'Too many requests, try again later';

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, window] of windows) {
      if (now >= window.resetTime) windows.delete(key);
    }
  }, Math.max(windowMs, 60_000));
  if (typeof sweep.unref === 'function') sweep.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as AuthedRequest).user;
    // A signed-in caller is limited per account, everyone else per address.
    const key = user ? `user:${user.id}` : `ip:${req.ip ?? req.socket.remoteAddress ?? 'unknown'}`;
    const now = Date.now();
    const window = windows.get(key);

    if (!window || now >= window.resetTime) {
      windows.set(key, { count: 1, resetTime: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(max - 1));
      next();
      return;
    }

    if (window.count >= max) {
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(Math.ceil((window.resetTime - now) / 1000)));
      next(new ApiError(429, 'RATE_LIMITED', message));
      return;
    }

    window.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(max - window.count));
    next();
  };
}

export const linkCreationRateLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  message: 'Too many links created, try again later',
});

export const authRateLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  message: 'Too many sign-in attempts, try again later',
});
