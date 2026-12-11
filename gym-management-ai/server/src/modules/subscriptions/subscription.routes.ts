import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { UserRole } from '../../shared/constants/index.js';
import { subscriptionController } from './subscription.controller.js';
import {
  createSubscriptionSchema,
  freezeSubscriptionSchema,
  subscriptionIdParamSchema,
} from './subscription.schema.js';

export const subscriptionRouter = Router();

subscriptionRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.RECEPTIONIST));

subscriptionRouter.post(
  '/',
  validate(createSubscriptionSchema, 'body'),
  asyncHandler(subscriptionController.create)
);
subscriptionRouter.get('/', asyncHandler(subscriptionController.list));
subscriptionRouter.post('/expire', asyncHandler(subscriptionController.expireOverdue));
subscriptionRouter.get(
  '/:id',
  validate(subscriptionIdParamSchema, 'params'),
  asyncHandler(subscriptionController.getById)
);
subscriptionRouter.post(
  '/:id/freeze',
  validate(subscriptionIdParamSchema, 'params'),
  validate(freezeSubscriptionSchema, 'body'),
  asyncHandler(subscriptionController.freeze)
);
subscriptionRouter.post(
  '/:id/unfreeze',
  validate(subscriptionIdParamSchema, 'params'),
  asyncHandler(subscriptionController.unfreeze)
);
subscriptionRouter.post(
  '/:id/cancel',
  validate(subscriptionIdParamSchema, 'params'),
  asyncHandler(subscriptionController.cancel)
);
