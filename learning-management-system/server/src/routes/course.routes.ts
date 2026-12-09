import { Router } from 'express';
import {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  togglePublish,
} from '../controllers/course.controller';
import { authenticate, optionalAuthenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody, validateQuery } from '../middlewares/validate.middleware';
import { createCourseSchema, updateCourseSchema, courseQuerySchema } from '../validators/course.validator';
import { Role } from '../domain/enums';

const router = Router();

router.get('/', optionalAuthenticate, validateQuery(courseQuerySchema), getCourses);
router.get('/:id', optionalAuthenticate, getCourseById);
router.post('/', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), validateBody(createCourseSchema), createCourse);
router.put('/:id', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), validateBody(updateCourseSchema), updateCourse);
router.delete('/:id', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), deleteCourse);
router.patch('/:id/publish', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), togglePublish);

export default router;
