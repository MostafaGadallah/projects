import { Router } from 'express';
import { CheckInController } from './checkin.controller';
import { authenticate, requireRole } from '../../middlewares/auth.middleware';

const router = Router({ mergeParams: true });

// Mounted at /api/events/:eventId
router.post('/check-in', authenticate, requireRole('ORGANIZER', 'ADMIN'), CheckInController.checkIn);
router.get('/check-in-summary', authenticate, requireRole('ORGANIZER', 'ADMIN'), CheckInController.getSummary);
router.get('/attendees', authenticate, requireRole('ORGANIZER', 'ADMIN'), CheckInController.getAttendees);

export default router;
