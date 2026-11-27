import { Router } from 'express';
import { TrackingController } from '../controllers/tracking.controller';

const router = Router();

// Public endpoint - no auth required
router.get('/:trackingNumber', TrackingController.getTrackingInfo);

export default router;
