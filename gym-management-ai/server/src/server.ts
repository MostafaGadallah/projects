import { createServer } from 'http';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { logger } from './infrastructure/logger/index.js';
import { disconnectPrisma } from './infrastructure/database/prisma.js';
import { disconnectRedis } from './infrastructure/redis/client.js';
import { listenServerWithFallback } from './utils/listen';

// Validate environment variables before doing anything else
const env = getEnv();

const app = createApp();
const httpServer = createServer(app);

// --- Socket.IO will be attached here in Phase 14 ---
// const io = new Server(httpServer, { ... });

// --- Start Server ---
listenServerWithFallback(httpServer, env.PORT, (port) => {
  logger.info(
    {
      port: port,
      env: env.NODE_ENV,
      pid: process.pid,
    },
    `🏋️ Gym Management API running on port ${port}`
  );
});

// --- Graceful Shutdown ---
const shutdown = async (signal: string): Promise<void> => {
  logger.info({ signal }, 'Shutdown signal received, closing gracefully...');

  // Stop accepting new connections
  httpServer.close(async () => {
    logger.info('HTTP server closed');

    try {
      // Disconnect from database and Redis
      await Promise.allSettled([disconnectPrisma(), disconnectRedis()]);
      logger.info('All connections closed. Exiting.');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error during shutdown');
      process.exit(1);
    }
  });

  // Force exit after 10 seconds if graceful shutdown stalls
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle uncaught errors
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception — shutting down');
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'Unhandled rejection — shutting down');
  process.exit(1);
});

export { httpServer };
