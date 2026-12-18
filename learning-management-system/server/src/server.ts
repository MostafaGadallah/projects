import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, env.PORT, (port) => {
  console.log(`[LMS Backend] Server running on port ${port} in ${env.NODE_ENV} mode`);
});

const gracefulShutdown = async (signal: string) => {
  console.log(`[LMS Backend] ${signal} signal received. Closing HTTP server...`);
  server.close(async () => {
    console.log('[LMS Backend] HTTP server closed.');
    await prisma.$disconnect();
    console.log('[LMS Backend] Database connection closed. Exiting process.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
