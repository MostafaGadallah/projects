import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { initRealtime } from './realtime/socket';
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, env.PORT, (port) => {
  console.log(`[Server] Real-time Chat API running on port ${port} in ${env.NODE_ENV} mode`);
});

// Initialize Socket.IO attached to existing HTTP server
initRealtime(server);

const gracefulShutdown = async (signal: string) => {
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log('[Server] HTTP server & Prisma disconnected. Process exiting.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
