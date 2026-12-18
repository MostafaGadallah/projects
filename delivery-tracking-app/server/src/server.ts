import app from './app';
import { env } from './config/env';
import { prisma } from './config/database';
import { initRealtime } from './realtime/tracking';
import { listenWithFallback } from './utils/listen';

const PORT = env.PORT || 5000;

const server = listenWithFallback(app, PORT, (port) => {
  console.log(`🚀 Delivery Tracking Server running on port ${port} [${env.NODE_ENV}]`);
});

initRealtime(server);

const gracefulShutdown = async () => {
  console.log('Shutting down server gracefully...');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('Database disconnected. Process exited.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
