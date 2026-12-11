import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { UserRole } from '../../shared/constants/index.js';
import { coachController } from './coach.controller.js';
import { assignCoachSchema, assignmentIdParamSchema } from './coach.schema.js';

export const coachRouter = Router();

coachRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.RECEPTIONIST));

coachRouter.post('/', validate(assignCoachSchema, 'body'), asyncHandler(coachController.assign));
coachRouter.get('/', asyncHandler(coachController.list));
coachRouter.post(
  '/:id/end',
  validate(assignmentIdParamSchema, 'params'),
  asyncHandler(coachController.end)
);
