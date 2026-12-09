import { Router } from 'express';
import {
  getQuizzesForCourse,
  getQuizDetails,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  addQuestion,
  submitQuizAttempt,
  getMyAttempts,
} from '../controllers/quiz.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import {
  createQuizSchema,
  updateQuizSchema,
  createQuestionSchema,
  submitQuizAttemptSchema,
} from '../validators/quiz.validator';
import { Role } from '../domain/enums';

export const courseQuizRouter = Router({ mergeParams: true });
export const quizRouter = Router();

// /api/courses/:courseId/quizzes
courseQuizRouter.get('/', authenticate, getQuizzesForCourse);
courseQuizRouter.post(
  '/',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(createQuizSchema),
  createQuiz
);

// /api/quizzes/:id
quizRouter.get('/:id', authenticate, getQuizDetails);
quizRouter.put(
  '/:id',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(updateQuizSchema),
  updateQuiz
);
quizRouter.delete('/:id', authenticate, requireRole(Role.INSTRUCTOR, Role.ADMIN), deleteQuiz);
quizRouter.post(
  '/:id/questions',
  authenticate,
  requireRole(Role.INSTRUCTOR, Role.ADMIN),
  validateBody(createQuestionSchema),
  addQuestion
);
quizRouter.post(
  '/:id/submit',
  authenticate,
  requireRole(Role.STUDENT),
  validateBody(submitQuizAttemptSchema),
  submitQuizAttempt
);
quizRouter.get('/:id/my-attempts', authenticate, requireRole(Role.STUDENT), getMyAttempts);
