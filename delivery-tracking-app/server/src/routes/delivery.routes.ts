import { Router } from 'express';
import { DeliveryController } from '../controllers/delivery.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { createDeliverySchema, updateDeliveryStatusSchema } from '../validators/delivery.validator';

const router = Router();

router.use(authenticate);

// Customer endpoints
router.post(
  '/',
  requireRole('CUSTOMER', 'ADMIN'),
  validateRequest(createDeliverySchema),
  DeliveryController.createDelivery
);
router.get('/', requireRole('CUSTOMER', 'ADMIN'), DeliveryController.getDeliveries);
router.get('/:id', DeliveryController.getDeliveryById);
router.post('/:id/cancel', requireRole('CUSTOMER', 'ADMIN'), DeliveryController.cancelDelivery);
router.patch(
  '/:id/status',
  validateRequest(updateDeliveryStatusSchema),
  DeliveryController.updateStatus
);

export default router;
