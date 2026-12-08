import Redis from 'ioredis';
import { getEnv } from '../../config/env.js';
import { logger } from '../logger/index.js';

let redis: Redis | undefined;

/**
 * Returns the Redis client singleton.
 * Lazily initializes on first call.
 */
/** True when REDIS_URL is set. Redis is optional: nothing here needs it. */
export function isRedisConfigured(): boolean {
  return Boolean(getEnv().REDIS_URL);
}

export function getRedisClient(): Redis {
  if (redis) return redis;

  const env = getEnv();
  if (!env.REDIS_URL) {
    throw new Error('REDIS_URL is not configured');
  }

  redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy(times: number) {
      const delay = Math.min(times * 200, 5000);
      logger.warn({ attempt: times, delay }, 'Redis connection retry');
      return delay;
    },
    lazyConnect: true,
  });

  redis.on('connect', () => {
    logger.info('Redis client connected');
  });

  redis.on('error', (err) => {
    logger.error({ error: err.message }, 'Redis client error');
  });

  redis.on('close', () => {
    logger.warn('Redis connection closed');
  });

  return redis;
}

/**
 * Disconnects the Redis client.
 * Call during graceful shutdown.
 */
export async function disconnectRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = undefined;
    logger.info('Redis client disconnected');
  }
}

/**
 * Tests the Redis connection.
 * Returns true if the connection is healthy.
 */
export async function testRedisConnection(): Promise<boolean> {
  if (!isRedisConfigured()) return false;
  try {
    const client = getRedisClient();
    const pong = await client.ping();
    return pong === 'PONG';
  } catch (error) {
    logger.error({ error }, 'Redis connection test failed');
    return false;
  }
}
