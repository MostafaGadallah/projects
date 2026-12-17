import app from './app';
import { config } from './config/env';
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, config.port, (port) => {
  console.log(`=================================`);
  console.log(`🚀 Campus Companion Server Started`);
  console.log(`📡 Listening on Port: ${port}`);
  console.log(`🌍 Environment: ${config.nodeEnv}`);
  console.log(`🔗 Health Check: http://localhost:${port}/api/health`);
  console.log(`=================================`);
});

// Handle uncaught exceptions and rejections
process.on('unhandledRejection', (reason: Error) => {
  console.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

export default server;
