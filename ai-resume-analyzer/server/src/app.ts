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

  // How many proxy hops to believe for req.ip. 0 keeps the socket address, so
  // a client cannot choose its own rate-limit bucket with a header.
  app.set('trust proxy', env.TRUST_PROXY);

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
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // API Routes
  app.use('/api', healthRoutes);
  app.use('/api', analysisRoutes);

  // Error & 404 Middleware
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
