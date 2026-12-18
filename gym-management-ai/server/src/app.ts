import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { getEnv } from './config/env.js';
import { requestLogger } from './shared/middleware/request-logger.middleware.js';
import { errorHandler } from './shared/middleware/error.middleware.js';
import { healthRouter } from './modules/health/health.routes.js';
import { memberRouter } from './modules/members/member.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { subscriptionRouter } from './modules/subscriptions/subscription.routes.js';
import { checkInRouter } from './modules/checkins/checkin.routes.js';
import { paymentRouter } from './modules/payments/payment.routes.js';
import { coachRouter } from './modules/coaches/coach.routes.js';
import { workoutPlanRouter } from './modules/workout-plans/workout-plan.routes.js';
import { progressRouter } from './modules/progress/progress.routes.js';
import { statsRouter } from './modules/stats/stats.routes.js';
import { NotFoundError } from './shared/errors/app-error.js';

/**
 * Creates and configures the Express application.
 * Separating app creation from server startup enables testing with supertest.
 */
export function createApp(): express.Express {
  const app = express();
  const env = getEnv();

  // --- Security Middleware ---
  app.use(helmet());
  app.use(
    cors({
      // The client runs on its own port (3109 under `npm run dev:all`);
      // CORS_ORIGIN in .env overrides it, and 127.0.0.1 is the same client.
      origin: [env.CORS_ORIGIN, env.CORS_ORIGIN.replace('//localhost', '//127.0.0.1')],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // --- Parsing & Compression ---
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(compression());

  // --- Request Logging ---
  app.use(requestLogger);

  // --- Health Check (outside /api prefix, always accessible) ---
  app.use('/health', healthRouter);

  // --- API Routes ---
  app.use('/api/auth', authRouter);
  app.use('/api/members', memberRouter);
  app.use('/api/subscriptions', subscriptionRouter);
  app.use('/api/check-ins', checkInRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/coach-assignments', coachRouter);
  app.use('/api/workout-plans', workoutPlanRouter);
  app.use('/api/progress', progressRouter);
  app.use('/api/stats', statsRouter);

  // --- API Root and route index ---
  // The root used to advertise /api/docs without such a route existing. The
  // index below is the real list of what is mounted, so it cannot go stale in
  // the same way: it is written next to the mounts it describes.
  const routeIndex = [
    { path: '/health', what: 'Health, including the database check' },
    { path: '/api/auth', what: 'Register, login, me, and the admin account list' },
    { path: '/api/members', what: 'Members on a membership plan' },
    { path: '/api/subscriptions', what: 'Subscriptions, freeze, resume, cancel, expiry' },
    { path: '/api/check-ins', what: 'Attendance' },
    { path: '/api/payments', what: 'Payments ledger and refunds' },
    { path: '/api/coach-assignments', what: 'Coaches and the members they hold' },
    { path: '/api/workout-plans', what: 'Workout plans from the local generator' },
    { path: '/api/progress', what: 'Weight, body fat and waist over time' },
    { path: '/api/stats', what: 'Dashboard overview' },
  ];

  const apiInfo = {
    name: 'Gym Management & AI Coaching Platform API',
    version: '1.0.0',
    documentation: '/api/docs',
  };

  app.get('/api', (_req, res) => {
    res.json({ success: true, data: apiInfo });
  });

  app.get('/api/docs', (_req, res) => {
    res.json({ success: true, data: { ...apiInfo, routes: routeIndex } });
  });

  // --- 404 Handler for unmatched routes ---
  app.use((_req, _res, next) => {
    next(new NotFoundError('The requested endpoint does not exist', 'ENDPOINT_NOT_FOUND'));
  });

  // --- Global Error Handler (must be last) ---
  app.use(errorHandler);

  return app;
}
