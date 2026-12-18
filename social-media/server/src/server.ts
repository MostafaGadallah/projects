import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/db';
import { socketManager } from './sockets/socketManager';
import { listenServerWithFallback } from './utils/listen';

const app = createApp();
const server = http.createServer(app);

// Initialize Socket.IO
socketManager.init(server);

const startServer = async () => {
  try {
    listenServerWithFallback(server, env.PORT, (port) => {
      logger.info(`🚀 Server running on port ${port} in ${env.NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

const gracefulShutdown = async () => {
  logger.info('Shutting down server gracefully...');
  server.close(async () => {
    await prisma.$disconnect();
    logger.info('Database connection closed. Exiting process.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

startServer();
