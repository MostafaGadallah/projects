import { Router } from 'express';
import { uploadMiddleware } from '../middleware/upload.middleware';
import { analysisRateLimiter } from '../middleware/rateLimit.middleware';
import { handleAnalysis } from '../controllers/analysis.controller';

const router = Router();

router.post(
  '/analysis',
  analysisRateLimiter,
  uploadMiddleware.single('resume'),
  handleAnalysis
);

export default router;
