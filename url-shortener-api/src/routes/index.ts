import { Router } from 'express';
import healthRoutes from './health.routes';
import { linkApiRouter } from './link.routes';

const router = Router();

router.use('/', healthRoutes);
router.use('/', linkApiRouter);

export default router;
