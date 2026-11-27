import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { followController } from '../controllers/follow.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { updateProfileSchema, searchUserSchema } from '../validators/user.validator';
import { paginationQuerySchema } from '../validators/post.validator';

const router = Router();

// Search & Profile routes
router.get('/search', authenticate, validate(searchUserSchema), userController.searchUsers);
router.patch('/me', authenticate, validate(updateProfileSchema), userController.updateProfile);
router.get('/:username', userController.getProfile);

// Follow system routes
router.post('/:userId/follow', authenticate, followController.followUser);
router.delete('/:userId/follow', authenticate, followController.unfollowUser);
router.get('/:userId/followers', validate(paginationQuerySchema), followController.getFollowers);
router.get('/:userId/following', validate(paginationQuerySchema), followController.getFollowing);

export default router;
