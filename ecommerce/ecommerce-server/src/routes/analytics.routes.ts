import { Router } from 'express';
import {
  getOverviewAnalytics,
  getRevenueAnalytics,
  getTopProductsAnalytics,
  getOrderStatusAnalytics,
} from '../controllers/analytics.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

router.get('/overview', getOverviewAnalytics);
router.get('/revenue', getRevenueAnalytics);
router.get('/top-products', getTopProductsAnalytics);
router.get('/order-status', getOrderStatusAnalytics);

export default router;
