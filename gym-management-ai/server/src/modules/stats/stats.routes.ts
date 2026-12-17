import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { sendSuccess } from '../../shared/utils/response.js';
import { UserRole } from '../../shared/constants/index.js';
import { statsService } from './stats.service.js';

export const statsRouter = Router();

statsRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.RECEPTIONIST));

statsRouter.get(
  '/overview',
  asyncHandler(async (_req: Request, res: Response) => {
    sendSuccess(res, await statsService.overview());
  })
);
