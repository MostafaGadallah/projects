import app from './app';
import { config } from './config/env';

const server = app.listen(config.port, "0.0.0.0" , () => {
  console.log(`=================================`);
  console.log(`🚀 Campus Companion Server Started`);
  console.log(`📡 Listening on Port: ${config.port}`);
  console.log(`🌍 Environment: ${config.nodeEnv}`);
  console.log(`🔗 Health Check: http://localhost:${config.port}/api/health`);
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
