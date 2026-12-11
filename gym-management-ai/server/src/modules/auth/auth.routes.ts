import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { authController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schema.js';
import { UserRole } from '../../shared/constants/index.js';

export const authRouter = Router();

authRouter.post('/register', validate(registerSchema, 'body'), asyncHandler(authController.register));
authRouter.post('/login', validate(loginSchema, 'body'), asyncHandler(authController.login));
authRouter.get('/me', authenticate, asyncHandler(authController.me));
authRouter.get(
  '/users',
  authenticate,
  authorize(UserRole.ADMIN),
  asyncHandler(authController.listUsers)
);
