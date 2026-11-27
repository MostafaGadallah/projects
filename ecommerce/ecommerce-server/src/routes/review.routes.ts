import { Router } from 'express';
import {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
} from '../controllers/review.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createReviewSchema, updateReviewSchema } from '../validators/review.validator.js';

const router = Router({ mergeParams: true });

// GET /api/products/:productId/reviews
router.get('/', getProductReviews);

// POST /api/products/:productId/reviews
router.post('/', requireAuth, validate(createReviewSchema), createReview);

export default router;
