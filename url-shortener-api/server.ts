import app from './src/app';
import { env } from './src/config/env';

const server = app.listen(env.PORT, () => {
  console.log(`[server]: Server is running at http://localhost:${env.PORT} in ${env.NODE_ENV} mode`);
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
