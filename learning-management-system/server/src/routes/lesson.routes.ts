import { Router } from 'express';
import {
  getLessonsForCourse,
  getLessonById,
  createLesson,
  updateLesson,
  deleteLesson,
} from '../controllers/lesson.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { createLessonSchema, updateLessonSchema } from '../validators/lesson.validator';
import { Role } from '../domain/enums';

export const courseLessonRouter = Router({ mergeParams: true });
export const lessonRouter = Router();

// Routes nested under /api/courses/:courseId/lessons
courseLessonRouter.get('/', authenticate, getLessonsForCourse);
courseLessonRouter.post(
  '/',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(createLessonSchema),
  createLesson
);

// Routes under /api/lessons/:id
lessonRouter.get('/:id', authenticate, getLessonById);
lessonRouter.put(
  '/:id',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(updateLessonSchema),
  updateLesson
);
lessonRouter.delete('/:id', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), deleteLesson);
