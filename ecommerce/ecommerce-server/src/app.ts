import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/order.routes.js';
import reviewRoutes from './routes/review.routes.js';
import reviewStandaloneRoutes from './routes/review-standalone.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';

const app: Express = express();

// Security and utility middleware
app.use(helmet());
// The storefront runs on its own port (3107 under `npm run dev:all`), so the
// allowed origin has to be that one, not the old Vite default. CLIENT_URL in
// .env overrides it; the 127.0.0.1 spelling is the same client.
app.use(
  cors({
    origin: [env.CLIENT_URL, env.CLIENT_URL.replace('//localhost', '//127.0.0.1')],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health Check Endpoint (Requirement 6)
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// Route Mounts
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/products/:productId/reviews', reviewRoutes);
app.use('/api/reviews', reviewStandaloneRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin/analytics', analyticsRoutes);

// Error and 404 Handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
