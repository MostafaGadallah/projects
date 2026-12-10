import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorizeRoles } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { updateUserStatusSchema } from '../validators/admin.validator';

const router = Router();
const controller = new AdminController();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/users', (req, res, next) => controller.getUsers(req, res, next));
router.patch('/users/:id/status', validate(updateUserStatusSchema), (req, res, next) =>
  controller.updateUserStatus(req, res, next)
);
router.get('/projects', (req, res, next) => controller.getProjects(req, res, next));
router.get('/analytics', (req, res, next) => controller.getGlobalAnalytics(req, res, next));
router.get('/requests', (req, res, next) => controller.getGlobalAnalytics(req, res, next));

export default router;
