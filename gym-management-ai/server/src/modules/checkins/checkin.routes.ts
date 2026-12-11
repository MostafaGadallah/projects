import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { UserRole } from '../../shared/constants/index.js';
import { checkInController } from './checkin.controller.js';
import { createCheckInSchema } from './checkin.schema.js';

export const checkInRouter = Router();

checkInRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.RECEPTIONIST));

checkInRouter.post(
  '/',
  validate(createCheckInSchema, 'body'),
  asyncHandler(checkInController.create)
);
checkInRouter.get('/', asyncHandler(checkInController.list));
