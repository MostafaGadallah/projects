import { Router } from 'express';
import type { Request, Response } from 'express';
import { testDatabaseConnection } from '../../infrastructure/database/prisma.js';
import { testRedisConnection } from '../../infrastructure/redis/client.js';
import { logger } from '../../infrastructure/logger/index.js';

const healthRouter = Router();

interface HealthCheckResult {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  checks: {
    database: { status: 'up' | 'down'; latencyMs?: number };
    redis: { status: 'up' | 'down' | 'not_configured'; latencyMs?: number };
  };
}

healthRouter.get('/', async (_req: Request, res: Response) => {
  const start = Date.now();

  // Check database
  const dbStart = Date.now();
  let dbHealthy = false;
  try {
    dbHealthy = await testDatabaseConnection();
  } catch {
    dbHealthy = false;
  }
  const dbLatency = Date.now() - dbStart;

  // Check Redis
  const redisStart = Date.now();
  let redisHealthy = false;
  try {
    redisHealthy = await testRedisConnection();
  } catch {
    redisHealthy = false;
  }
  const redisLatency = Date.now() - redisStart;

  const allHealthy = dbHealthy && redisHealthy;
  const anyHealthy = dbHealthy || redisHealthy;

  const result: HealthCheckResult = {
    status: allHealthy ? 'healthy' : anyHealthy ? 'degraded' : 'unhealthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env['npm_package_version'] ?? '1.0.0',
    checks: {
      database: {
        status: dbHealthy ? 'up' : 'down',
        latencyMs: dbLatency,
      },
      redis: {
        status: redisHealthy ? 'up' : 'down',
        latencyMs: redisLatency,
      },
    },
  };

  const statusCode = result.status === 'healthy' ? 200 : result.status === 'degraded' ? 200 : 503;

  if (result.status !== 'healthy') {
    logger.warn({ health: result }, 'Health check returned non-healthy status');
  }

  res.status(statusCode).json(result);
});

export { healthRouter };
