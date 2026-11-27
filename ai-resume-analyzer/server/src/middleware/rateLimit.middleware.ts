import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/apiError';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const windowMs = 15 * 60 * 1000; // 15 minutes
const maxRequests = 10; // 10 analysis requests per window per IP
const ipStore = new Map<string, RateLimitRecord>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of ipStore.entries()) {
    if (now > record.resetTime) {
      ipStore.delete(ip);
    }
  }
}, 5 * 60 * 1000);

export const analysisRateLimiter = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const clientIp =
    (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown-ip';
  const now = Date.now();

  const record = ipStore.get(clientIp);

  if (!record || now > record.resetTime) {
    ipStore.set(clientIp, {
      count: 1,
      resetTime: now + windowMs,
    });
    return next();
  }

  if (record.count >= maxRequests) {
    return next(
      new ApiError(
        429,
        'TOO_MANY_REQUESTS',
        'Too many resume analysis requests from this IP. Please try again in a few minutes.'
      )
    );
  }

  record.count += 1;
  next();
};
