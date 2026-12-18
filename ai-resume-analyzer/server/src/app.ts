import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes';
import analysisRoutes from './routes/analysis.routes';
import { notFoundHandler } from './middleware/notFound.middleware';
import { errorHandler } from './middleware/error.middleware';
import { env } from './config/env';

export const createApp = (): Express => {
  const app = express();

  // Security & Middleware
  app.use(helmet());
  // The client runs on its own port (3102 under `npm run dev:all`); CLIENT_URL
  // in .env overrides it, and 127.0.0.1 is the same client.
  app.use(
    cors({
      origin: [env.CLIENT_URL, env.CLIENT_URL.replace('//localhost', '//127.0.0.1')],
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // API Routes
  app.use('/api', healthRoutes);
  app.use('/api', analysisRoutes);

  // Error & 404 Middleware
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
