import { Request, Response } from 'express';
import { QuizService } from '../services/quiz.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const quizService = new QuizService();

export const getQuizzesForCourse = catchAsync(async (req: Request, res: Response) => {
  const quizzes = await quizService.getQuizzesForCourse(req.params.courseId as string, req.user!);
  return sendSuccess(res, quizzes, 'Quizzes retrieved successfully', 200);
});

export const getQuizDetails = catchAsync(async (req: Request, res: Response) => {
  const quiz = await quizService.getQuizDetails(req.params.id as string, req.user!);
  return sendSuccess(res, quiz, 'Quiz details retrieved successfully', 200);
});

export const createQuiz = catchAsync(async (req: Request, res: Response) => {
  const quiz = await quizService.createQuiz(req.params.courseId as string, req.body, req.user!);
  return sendSuccess(res, quiz, 'Quiz created successfully', 201);
});

export const updateQuiz = catchAsync(async (req: Request, res: Response) => {
  const quiz = await quizService.updateQuiz(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, quiz, 'Quiz updated successfully', 200);
});

export const deleteQuiz = catchAsync(async (req: Request, res: Response) => {
  await quizService.deleteQuiz(req.params.id as string, req.user!);
  return sendSuccess(res, null, 'Quiz deleted successfully', 200);
});

export const addQuestion = catchAsync(async (req: Request, res: Response) => {
  const question = await quizService.addQuestion(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, question, 'Question added to quiz successfully', 201);
});

export const submitQuizAttempt = catchAsync(async (req: Request, res: Response) => {
  const attempt = await quizService.submitQuizAttempt(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, attempt, 'Quiz attempt submitted and evaluated successfully', 201);
});

export const getMyAttempts = catchAsync(async (req: Request, res: Response) => {
  const attempts = await quizService.getMyAttempts(req.params.id as string, req.user!);
  return sendSuccess(res, attempts, 'Quiz attempts retrieved successfully', 200);
});
