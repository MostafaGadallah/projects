import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validation.middleware';
import { assignDriverSchema, updateDriverStatusSchema } from '../validators/delivery.validator';
import { adminCreateUserSchema } from '../validators/auth.validator';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.post('/users', validateRequest(adminCreateUserSchema), AdminController.createUser);
router.get('/stats', AdminController.getPlatformStats);
router.get('/drivers', AdminController.listDrivers);
router.get('/drivers/:id', AdminController.getDriverById);
router.patch('/drivers/:id/status', validateRequest(updateDriverStatusSchema), AdminController.updateDriverStatus);
router.get('/deliveries', AdminController.getAllDeliveries);
router.post('/deliveries/:deliveryId/assign', validateRequest(assignDriverSchema), AdminController.assignDriver);
router.post('/deliveries/:deliveryId/reassign', validateRequest(assignDriverSchema), AdminController.reassignDriver);

export default router;
