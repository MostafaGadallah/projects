import { Router } from 'express';
import {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator.js';
import { Role } from '../types/index.js';

const router = Router();

router.get('/', getCategories);
router.get('/:id', getCategoryById);

// Admin-only routes
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN' as Role),
  validate(createCategorySchema),
  createCategory
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN' as Role),
  validate(updateCategorySchema),
  updateCategory
);

router.delete('/:id', requireAuth, requireRole('ADMIN' as Role), deleteCategory);

export default router;
