import { Router } from 'express';
import {
  getExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
} from '../controllers/exam.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', getExams);
router.post('/', createExam);
router.get('/:id', getExamById);
router.patch('/:id', updateExam);
router.delete('/:id', deleteExam);

export default router;
