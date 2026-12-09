import { Router } from 'express';
import {
  getAssignmentsForCourse,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getMySubmission,
  gradeSubmission,
} from '../controllers/assignment.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import {
  createAssignmentSchema,
  updateAssignmentSchema,
  submitAssignmentSchema,
  gradeSubmissionSchema,
} from '../validators/assignment.validator';
import { Role } from '../domain/enums';

export const courseAssignmentRouter = Router({ mergeParams: true });
export const assignmentRouter = Router();
export const submissionRouter = Router();

// /api/courses/:courseId/assignments
courseAssignmentRouter.get('/', authenticate, getAssignmentsForCourse);
courseAssignmentRouter.post(
  '/',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(createAssignmentSchema),
  createAssignment
);

// /api/assignments/:id
assignmentRouter.put(
  '/:id',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(updateAssignmentSchema),
  updateAssignment
);
assignmentRouter.delete('/:id', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), deleteAssignment);
assignmentRouter.post(
  '/:id/submit',
  authenticate,
  requireRole(Role.STUDENT),
  validateBody(submitAssignmentSchema),
  submitAssignment
);
assignmentRouter.get('/:id/my-submission', authenticate, requireRole(Role.STUDENT), getMySubmission);

// /api/submissions/:submissionId/grade
submissionRouter.patch(
  '/:submissionId/grade',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(gradeSubmissionSchema),
  gradeSubmission
);
