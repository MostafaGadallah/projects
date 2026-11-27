import { Router } from 'express';
import { postController } from '../controllers/post.controller';
import { likeController } from '../controllers/like.controller';
import { commentController } from '../controllers/comment.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { createPostSchema, updatePostSchema, paginationQuerySchema } from '../validators/post.validator';
import { createCommentSchema } from '../validators/comment.validator';

const router = Router();

// Feed route
router.get('/feed', authenticate, validate(paginationQuerySchema), postController.getFeed);

// Post CRUD routes
router.post('/', authenticate, validate(createPostSchema), postController.createPost);
router.get('/:id', postController.getPost);
router.patch('/:id', authenticate, validate(updatePostSchema), postController.updatePost);
router.delete('/:id', authenticate, postController.deletePost);

// Like routes
router.post('/:postId/like', authenticate, likeController.likePost);
router.delete('/:postId/like', authenticate, likeController.unlikePost);

// Comment routes attached to post
router.post('/:postId/comments', authenticate, validate(createCommentSchema), commentController.createComment);
router.get('/:postId/comments', validate(paginationQuerySchema), commentController.getComments);

export default router;
