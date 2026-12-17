import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { UserRole } from '../../shared/constants/index.js';
import { progressController } from './progress.controller.js';
import { createMeasurementSchema, memberIdParamSchema } from './progress.schema.js';

export const progressRouter = Router();

progressRouter.use(
  authenticate,
  authorize(UserRole.ADMIN, UserRole.RECEPTIONIST, UserRole.COACH)
);

progressRouter.post(
  '/',
  validate(createMeasurementSchema, 'body'),
  asyncHandler(progressController.create)
);
progressRouter.get(
  '/members/:memberId',
  validate(memberIdParamSchema, 'params'),
  asyncHandler(progressController.list)
);
progressRouter.get(
  '/members/:memberId/trend',
  validate(memberIdParamSchema, 'params'),
  asyncHandler(progressController.trend)
);
