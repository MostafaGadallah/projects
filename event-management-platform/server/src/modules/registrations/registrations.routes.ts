import { Router } from 'express';
import { RegistrationsController } from './registrations.controller';
import { authenticate } from '../../middlewares/auth.middleware';

const router = Router();

// Routes mounted at /api/me/registrations or /api/events/:eventId/register
router.get('/me', authenticate, RegistrationsController.myRegistrations);

export default router;
