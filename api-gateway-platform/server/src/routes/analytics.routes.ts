import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
const controller = new AnalyticsController();

router.use(authenticate);

router.get('/projects/:id/logs', (req, res, next) => controller.getProjectLogs(req, res, next));
router.get('/projects/:id/usage', (req, res, next) => controller.getProjectUsageSummary(req, res, next));
router.get('/projects/:id/usage/summary', (req, res, next) => controller.getProjectUsageSummary(req, res, next));

export default router;
