import { Router } from 'express';
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator';
import { Role } from '../domain/enums';

const router = Router();

router.get('/', getAllCategories);
router.get('/:id', getCategoryById);
router.post('/', authenticate, requireRole(Role.ADMIN, Role.INSTRUCTOR), validateBody(createCategorySchema), createCategory);
router.put('/:id', authenticate, requireRole(Role.ADMIN), validateBody(updateCategorySchema), updateCategory);
router.delete('/:id', authenticate, requireRole(Role.ADMIN), deleteCategory);

export default router;
