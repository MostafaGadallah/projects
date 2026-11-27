import { Request, Response } from 'express';
import { LessonService } from '../services/lesson.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const lessonService = new LessonService();

export const getLessonsForCourse = catchAsync(async (req: Request, res: Response) => {
  const lessons = await lessonService.getLessonsForCourse(req.params.courseId as string, req.user);
  return sendSuccess(res, lessons, 'Lessons retrieved successfully', 200);
});

export const getLessonById = catchAsync(async (req: Request, res: Response) => {
  const lesson = await lessonService.getLessonById(req.params.id as string, req.user);
  return sendSuccess(res, lesson, 'Lesson details retrieved successfully', 200);
});

export const createLesson = catchAsync(async (req: Request, res: Response) => {
  const lesson = await lessonService.createLesson(req.params.courseId as string, req.body, req.user!);
  return sendSuccess(res, lesson, 'Lesson created successfully', 201);
});

export const updateLesson = catchAsync(async (req: Request, res: Response) => {
  const lesson = await lessonService.updateLesson(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, lesson, 'Lesson updated successfully', 200);
});

export const deleteLesson = catchAsync(async (req: Request, res: Response) => {
  await lessonService.deleteLesson(req.params.id as string, req.user!);
  return sendSuccess(res, null, 'Lesson deleted successfully', 200);
});
