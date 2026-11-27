import { Router } from 'express';
import { chat } from '../controllers/ai.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post('/chat', chat);

export default router;
