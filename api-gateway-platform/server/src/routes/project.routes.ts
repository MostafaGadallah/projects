import { Router } from 'express';
import { ProjectController } from '../controllers/project.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validator';
import { updateRateLimitPolicySchema } from '../validators/rateLimit.validator';

const router = Router();
const controller = new ProjectController();

router.use(authenticate);

router.post('/', validate(createProjectSchema), (req, res, next) => controller.createProject(req, res, next));
router.get('/', (req, res, next) => controller.getProjects(req, res, next));
router.get('/:id', (req, res, next) => controller.getProjectById(req, res, next));
router.patch('/:id', validate(updateProjectSchema), (req, res, next) => controller.updateProject(req, res, next));
router.delete('/:id', (req, res, next) => controller.deleteProject(req, res, next));

// Rate limit policy routes
router.get('/:id/rate-limit', (req, res, next) => controller.getRateLimitPolicy(req, res, next));
router.put('/:id/rate-limit', validate(updateRateLimitPolicySchema), (req, res, next) =>
  controller.updateRateLimitPolicy(req, res, next)
);

export default router;
