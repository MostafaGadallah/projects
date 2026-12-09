import { Router } from 'express';
import { markLessonProgress, getCourseProgress } from '../controllers/progress.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { Role } from '../domain/enums';

export const lessonProgressRouter = Router({ mergeParams: true });
export const courseProgressRouter = Router({ mergeParams: true });

// Endpoint under /api/lessons/:lessonId/progress
lessonProgressRouter.post('/', authenticate, requireRole(Role.STUDENT), markLessonProgress);

// Endpoint under /api/courses/:courseId/progress
courseProgressRouter.get('/', authenticate, requireRole(Role.STUDENT), getCourseProgress);
