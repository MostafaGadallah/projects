import app from './app';
import { config } from './config/env';
import { prisma } from './config/prisma';
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, config.port, (port) => {
  console.log(`=================================`);
  console.log(`🚀 Campus Companion Server Started`);
  console.log(`📡 Listening on Port: ${port}`);
  console.log(`🌍 Environment: ${config.nodeEnv}`);
  console.log(`🔗 Health Check: http://localhost:${port}/api/health`);
  console.log(`=================================`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received, closing the database and the server`);
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

process.on('unhandledRejection', (reason: Error) => {
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

export default server;
