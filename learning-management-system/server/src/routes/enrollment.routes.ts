import { Router } from 'express';
import { enrollInCourse, getMyEnrollments } from '../controllers/enrollment.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { Role } from '../domain/enums';

export const courseEnrollmentRouter = Router({ mergeParams: true });
export const enrollmentRouter = Router();

// Endpoint under /api/courses/:courseId/enroll
courseEnrollmentRouter.post('/', authenticate, requireRole(Role.STUDENT), enrollInCourse);

// Endpoint under /api/enrollments/me
enrollmentRouter.get('/me', authenticate, requireRole(Role.STUDENT), getMyEnrollments);
