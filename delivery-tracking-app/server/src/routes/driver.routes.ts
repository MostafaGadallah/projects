import { Router } from 'express';
import { DriverController } from '../controllers/driver.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { updateDeliveryStatusSchema, updateTrackingSchema } from '../validators/delivery.validator';

const router = Router();

router.use(authenticate, requireRole('DRIVER', 'ADMIN'));

router.get('/deliveries', DriverController.getAssignedDeliveries);
router.get('/deliveries/:id', DriverController.getDeliveryById);
router.post('/deliveries/:id/accept', DriverController.acceptAssignment);
router.post('/deliveries/:id/reject', DriverController.rejectAssignment);
router.patch('/deliveries/:id/status', validateRequest(updateDeliveryStatusSchema), DriverController.updateStatus);
router.post('/deliveries/:id/tracking', validateRequest(updateTrackingSchema), DriverController.submitTracking);

export default router;
