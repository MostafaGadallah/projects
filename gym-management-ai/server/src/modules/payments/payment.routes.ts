import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { UserRole } from '../../shared/constants/index.js';
import { paymentController } from './payment.controller.js';
import { createPaymentSchema, paymentIdParamSchema } from './payment.schema.js';

export const paymentRouter = Router();

paymentRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.RECEPTIONIST));

paymentRouter.post('/', validate(createPaymentSchema, 'body'), asyncHandler(paymentController.create));
paymentRouter.get('/', asyncHandler(paymentController.list));
paymentRouter.get(
  '/:id',
  validate(paymentIdParamSchema, 'params'),
  asyncHandler(paymentController.getById)
);
paymentRouter.post(
  '/:id/refund',
  validate(paymentIdParamSchema, 'params'),
  asyncHandler(paymentController.refund)
);
