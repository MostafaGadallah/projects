import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { sendSuccess } from './utils/response';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import categoryRoutes from './modules/categories/categories.routes';
import eventRoutes from './modules/events/events.routes';
import registrationRoutes from './modules/registrations/registrations.routes';
import ticketRoutes from './modules/tickets/tickets.routes';
import checkInRoutes from './modules/checkin/checkin.routes';
import { RegistrationsController } from './modules/registrations/registrations.controller';
import { authenticate } from './middlewares/auth.middleware';

const app: Express = express();

// Security and Logging Middlewares
app.use(helmet());
// The client runs on its own port (3108 under `npm run dev:all`); CORS_ORIGIN
// in .env overrides it, and 127.0.0.1 is the same client.
app.use(
  cors({
    origin: [env.CORS_ORIGIN, env.CORS_ORIGIN.replace('//localhost', '//127.0.0.1')],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health Check Endpoint (PHASE 2 Requirement)
app.get('/api/health', (req: Request, res: Response) => {
  sendSuccess(res, {
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: env.NODE_ENV,
  }, 'Event Management Platform Backend API is healthy');
});

// API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);

// Event registration shortcut endpoints:
app.post('/api/events/:eventId/register', authenticate, RegistrationsController.register);
app.post('/api/events/:eventId/cancel-registration', authenticate, RegistrationsController.cancel);

// Event check-in sub-routes
app.use('/api/events/:eventId', checkInRoutes);

// Main resource routes
app.use('/api/events', eventRoutes);
app.use('/api/me/registrations', registrationRoutes);
app.use('/api/tickets', ticketRoutes);

// 404 & Error Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
