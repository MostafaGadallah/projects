import { Router } from 'express';
import { getProfile, updateProfile, deleteAccount } from '../controllers/profile.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', getProfile);
router.patch('/', updateProfile);
router.delete('/', deleteAccount);

export default router;
