import app from './src/app';
import { env } from './src/config/env';
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, env.PORT, (port) => {
  console.log(`[server]: Server is running at http://localhost:${port} in ${env.NODE_ENV} mode`);
});

const gracefulShutdown = (signal: string) => {
  console.log(`[server]: ${signal} received. Closing HTTP server...`);
  server.close(() => {
    console.log('[server]: HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
