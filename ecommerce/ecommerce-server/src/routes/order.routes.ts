import { Router } from 'express';
import {
  createOrder,
  getUserOrders,
  getOrderById,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
} from '../controllers/order.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validators/order.validator.js';
import { Role } from '../types/index.js';

const router = Router();

router.use(requireAuth);

// Customer endpoints
router.post('/', validate(createOrderSchema), createOrder);
router.get('/', getUserOrders);

// Admin-only order management endpoints
router.get('/admin/all', requireRole('ADMIN' as Role), getAllOrdersAdmin);
router.patch(
  '/admin/:id/status',
  requireRole('ADMIN' as Role),
  validate(updateOrderStatusSchema),
  updateOrderStatusAdmin
);

// Detail endpoint (accessible by owner or admin)
router.get('/:id', getOrderById);

export default router;
