import { Router } from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  enroll,
  unenroll,
} from '../controllers/course.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', getCourses);
router.post('/', createCourse);
router.get('/:id', getCourseById);
router.patch('/:id', updateCourse);
router.delete('/:id', deleteCourse);
router.post('/:id/enroll', enroll);
router.delete('/:id/enroll', unenroll);

export default router;
