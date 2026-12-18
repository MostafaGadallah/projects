import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes';
import { errorHandler } from './middleware/error.middleware';
import { env } from './config/env';

export const createApp = (): Express => {
  const app = express();

  // Security Middleware
  app.use(helmet());
  app.use(
    cors({
      // The portal runs on its own port (3103 under `npm run dev:all`);
      // CORS_ORIGIN in .env overrides it, and 127.0.0.1 is the same portal.
      origin: [env.CORS_ORIGIN, env.CORS_ORIGIN.replace('//localhost', '//127.0.0.1')],
      credentials: true,
    })
  );

  // Request Body Parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Health Check
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'UP',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
    });
  });

  // Mount API & Gateway Routes
  app.use(routes);

  // Global Error Handler
  app.use(errorHandler);

  return app;
};
