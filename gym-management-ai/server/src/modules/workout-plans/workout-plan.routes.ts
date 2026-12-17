import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { UserRole } from '../../shared/constants/index.js';
import { workoutPlanController } from './workout-plan.controller.js';
import { generatePlanSchema, planIdParamSchema } from './workout-plan.schema.js';

export const workoutPlanRouter = Router();

workoutPlanRouter.use(
  authenticate,
  authorize(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.COACH)
);

workoutPlanRouter.post(
  '/generate',
  validate(generatePlanSchema, 'body'),
  asyncHandler(workoutPlanController.generate)
);
workoutPlanRouter.get('/', asyncHandler(workoutPlanController.list));
workoutPlanRouter.get(
  '/:id',
  validate(planIdParamSchema, 'params'),
  asyncHandler(workoutPlanController.getById)
);
workoutPlanRouter.post(
  '/:id/approve',
  validate(planIdParamSchema, 'params'),
  asyncHandler(workoutPlanController.approve)
);
