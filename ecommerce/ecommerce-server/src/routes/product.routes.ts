import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import {
  createProductSchema,
  updateProductSchema,
  getProductsQuerySchema,
} from '../validators/product.validator.js';
import { Role } from '../types/index.js';

const router = Router();

router.get('/', validate(getProductsQuerySchema), getProducts);
router.get('/:id', getProductById);

// Admin-only mutation routes
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN' as Role),
  validate(createProductSchema),
  createProduct
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN' as Role),
  validate(updateProductSchema),
  updateProduct
);

router.delete('/:id', requireAuth, requireRole('ADMIN' as Role), deleteProduct);

export default router;
