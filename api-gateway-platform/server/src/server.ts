import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`🚀 Developer API Gateway server running on port ${env.PORT}`);
  console.log(`📡 Healthcheck available at http://localhost:${env.PORT}/health`);
  console.log(`⚡ Gateway endpoint format: http://localhost:${env.PORT}/gateway/:projectId/*`);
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
