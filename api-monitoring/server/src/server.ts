import { app } from './app';
import { env } from './config/env';
import { verifyDatabaseConnection, prisma } from './config/database';
import { monitoringWorker } from './workers/monitoring.worker';

const startServer = async (): Promise<void> => {
  // Verify Database Connection at startup
  const isDbConnected = await verifyDatabaseConnection();

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    console.log(`   Health check: http://localhost:${env.PORT}/api/health`);
  });

  // Start background monitoring worker if DB is ready
  if (isDbConnected) {
    monitoringWorker.start();
  } else {
    console.warn('⚠️ Monitoring worker paused (database unavailable).');
  }

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
    monitoringWorker.stop();
    server.close(async () => {
      await prisma.$disconnect();
      console.log('👋 HTTP server closed and database disconnected.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer().catch((err) => {
  console.error('Fatal error during startup:', err);
  process.exit(1);
});
