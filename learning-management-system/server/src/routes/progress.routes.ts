import { Router } from 'express';
import { markLessonProgress, getCourseProgress } from '../controllers/progress.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { markProgressSchema } from '../validators/progress.validator';
import { Role } from '../domain/enums';

export const lessonProgressRouter = Router({ mergeParams: true });
export const courseProgressRouter = Router({ mergeParams: true });

// Endpoint under /api/lessons/:lessonId/progress
lessonProgressRouter.post(
  '/',
  authenticate,
  requireRole(Role.STUDENT),
  validateBody(markProgressSchema),
  markLessonProgress
);

// Endpoint under /api/courses/:courseId/progress
// A student reads their own progress; an instructor or admin needs to see it too,
// which the route refused outright before.
courseProgressRouter.get(
  '/',
  authenticate,
  requireRole(Role.STUDENT, Role.INSTRUCTOR, Role.ADMIN),
  getCourseProgress
);
