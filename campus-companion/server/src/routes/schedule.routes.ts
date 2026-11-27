import { Router } from 'express';
import {
  getSchedule,
  getScheduleEventById,
  createScheduleEvent,
  updateScheduleEvent,
  deleteScheduleEvent,
} from '../controllers/schedule.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', getSchedule);
router.post('/', createScheduleEvent);
router.get('/:id', getScheduleEventById);
router.patch('/:id', updateScheduleEvent);
router.delete('/:id', deleteScheduleEvent);

export default router;
