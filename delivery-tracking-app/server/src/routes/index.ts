import { Router } from 'express';
import authRoutes from './auth.routes';
import deliveryRoutes from './delivery.routes';
import adminRoutes from './admin.routes';
import driverRoutes from './driver.routes';
import trackingRoutes from './tracking.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/admin', adminRoutes);
router.use('/driver', driverRoutes);
router.use('/tracking', trackingRoutes);

export default router;
