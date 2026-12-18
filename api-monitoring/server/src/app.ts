import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import healthRouter from './routes/health.routes';
import endpointRouter from './routes/endpoint.routes';
import analyticsRouter from './routes/analytics.routes';
import alertRouter from './routes/alert.routes';
import { notFoundHandler } from './middleware/notFoundHandler';
import { errorHandler } from './middleware/errorHandler';
import { globalRateLimiter } from './middleware/rateLimiter';
import { env } from './config/env';

export const createApp = (): Express => {
  const app = express();

  // Security & Middleware
  app.use(helmet());
  // The dashboard runs on its own port (3104 under `npm run dev:all`);
  // CLIENT_URL in .env overrides it, and 127.0.0.1 is the same dashboard.
  app.use(
    cors({
      origin: [env.CLIENT_URL, env.CLIENT_URL.replace('//localhost', '//127.0.0.1')],
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
    app.use('/api', globalRateLimiter);
  }

  // API Routes
  app.use('/api/health', healthRouter);
  app.use('/api/endpoints', endpointRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/alerts', alertRouter);

  // 404 & Centralized Error Handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
export default app;
