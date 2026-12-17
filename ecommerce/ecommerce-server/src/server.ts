import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, env.PORT, (port) => {
  console.log(`🚀 E-Commerce Platform API server running on port ${port}`);
  console.log(`📡 Health endpoint: http://localhost:${port}/api/health`);
});

const gracefulShutdown = async () => {
  console.log(' Shutting down server gracefully...');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('👋 Database connection closed. Server exited.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
