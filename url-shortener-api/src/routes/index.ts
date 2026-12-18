import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import { linkApiRouter } from './link.routes';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/', linkApiRouter);

export default router;
