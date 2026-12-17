import { Router } from 'express';
import { validate } from '../../shared/middleware/validate.middleware.js';
import { authenticate, authorize } from '../../shared/middleware/auth.middleware.js';
import { UserRole } from '../../shared/constants/index.js';
import { asyncHandler } from '../../shared/utils/async-handler.js';
import { memberController } from './member.controller.js';
import {
  createMemberSchema,
  memberIdParamSchema,
  updateMemberSchema,
} from './member.schema.js';

export const memberRouter = Router();

// Member records are private to the gym's staff.
memberRouter.use(authenticate, authorize(UserRole.ADMIN, UserRole.RECEPTIONIST));

memberRouter.post('/', validate(createMemberSchema, 'body'), asyncHandler(memberController.create));
// The query string is parsed in the controller: Express 5 exposes req.query
// as a getter, so a middleware cannot replace it with the parsed object.
memberRouter.get('/', asyncHandler(memberController.list));
memberRouter.get(
  '/:id',
  validate(memberIdParamSchema, 'params'),
  asyncHandler(memberController.getById)
);
memberRouter.patch(
  '/:id',
  validate(memberIdParamSchema, 'params'),
  validate(updateMemberSchema, 'body'),
  asyncHandler(memberController.update)
);
memberRouter.delete(
  '/:id',
  validate(memberIdParamSchema, 'params'),
  asyncHandler(memberController.remove)
);
