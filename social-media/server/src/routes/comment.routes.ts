import { Router } from 'express';
import { commentController } from '../controllers/comment.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { updateCommentSchema } from '../validators/comment.validator';

const router = Router();

router.patch('/:id', authenticate, validate(updateCommentSchema), commentController.updateComment);
router.delete('/:id', authenticate, commentController.deleteComment);

export default router;
