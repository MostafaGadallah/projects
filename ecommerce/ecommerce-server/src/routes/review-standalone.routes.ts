import { Router } from 'express';
import { updateReview, deleteReview } from '../controllers/review.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateReviewSchema } from '../validators/review.validator.js';

const router = Router();

router.use(requireAuth);

router.patch('/:id', validate(updateReviewSchema), updateReview);
router.delete('/:id', deleteReview);

export default router;
