import { PrismaClient } from '@prisma/client';
import { getEnv, isDevelopment } from '../../config/env.js';
import { logger } from '../logger/index.js';

let prisma: PrismaClient | undefined;

/**
 * Returns the Prisma client singleton.
 * Lazily initializes and connects on first call.
 */
export function getPrismaClient(): PrismaClient {
  if (prisma) return prisma;

  const env = getEnv();

  prisma = new PrismaClient({
    datasourceUrl: env.DATABASE_URL,
    log: isDevelopment()
      ? [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'error' },
          { emit: 'event', level: 'warn' },
        ]
      : [{ emit: 'event', level: 'error' }],
  });

  // Log queries in development for debugging
  if (isDevelopment()) {
    (prisma as any).$on('query', (e: any) => {
      logger.debug({ query: e.query, duration: e.duration }, 'Prisma query');
    });
  }

  (prisma as any).$on('error', (e: any) => {
    logger.error({ target: e.target, message: e.message }, 'Prisma error');
  });

  return prisma;
}

/**
 * Disconnects the Prisma client.
 * Call during graceful shutdown.
 */
export async function disconnectPrisma(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    prisma = undefined;
    logger.info('Prisma client disconnected');
  }
}

/**
 * Tests the database connection.
 * Returns true if the connection is healthy.
 */
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error({ error }, 'Database connection test failed');
    return false;
  }
}
