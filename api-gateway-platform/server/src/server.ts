import { createApp } from './app';
import { env } from './config/env';
import { listenWithFallback } from './utils/listen';

const app = createApp();

const server = listenWithFallback(app, env.PORT, (port) => {
  console.log(`🚀 Developer API Gateway server running on port ${port}`);
  console.log(`📡 Healthcheck available at http://localhost:${port}/health`);
  console.log(`⚡ Gateway endpoint format: http://localhost:${port}/gateway/:projectId/*`);
});

const gracefulShutdown = () => {
  console.log('Shutting down API Gateway server gracefully...');
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
