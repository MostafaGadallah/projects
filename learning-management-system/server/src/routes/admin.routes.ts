import { Router } from 'express';
import { getPlatformStats, getUsers, updateUserRole } from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody, validateQuery } from '../middlewares/validate.middleware';
import { adminUserQuerySchema } from '../validators/admin.validator';
import { z } from 'zod';
import { Role } from '../domain/enums';

const router = Router();

router.use(authenticate, requireRole(Role.ADMIN));

router.get('/stats', getPlatformStats);
router.get('/users', validateQuery(adminUserQuerySchema), getUsers);
router.patch(
  '/users/:id/role',
  validateBody(
    z.object({
      role: z.nativeEnum(Role),
    })
  ),
  updateUserRole
);

export default router;
