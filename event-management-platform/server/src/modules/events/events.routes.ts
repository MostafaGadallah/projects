import { Router } from 'express';
import { EventsController } from './events.controller';
import { authenticate, optionalAuthenticate, requireRole } from '../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/', EventsController.listPublic);

// Authenticated organizer routes (my-events must precede :id)
router.get('/my-events', authenticate, requireRole('ORGANIZER', 'ADMIN'), EventsController.listMyEvents);

router.get('/:id', optionalAuthenticate, EventsController.getById);

// Organizer / Admin event management
router.post('/', authenticate, requireRole('ORGANIZER', 'ADMIN'), EventsController.create);
router.put('/:id', authenticate, requireRole('ORGANIZER', 'ADMIN'), EventsController.update);
router.post('/:id/publish', authenticate, requireRole('ORGANIZER', 'ADMIN'), EventsController.publish);
router.post('/:id/cancel', authenticate, requireRole('ORGANIZER', 'ADMIN'), EventsController.cancel);

export default router;
