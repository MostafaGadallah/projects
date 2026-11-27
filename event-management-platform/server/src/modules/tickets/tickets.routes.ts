import { Router } from 'express';
import { TicketsController } from './tickets.controller';
import { authenticate } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/me', authenticate, TicketsController.getMyTickets);
router.post('/validate', authenticate, TicketsController.validateTicket);
router.get('/:id', authenticate, TicketsController.getById);

export default router;
