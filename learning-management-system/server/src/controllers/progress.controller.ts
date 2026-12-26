import { Request, Response } from 'express';
import { ProgressService } from '../services/progress.service';
import { MarkProgressInput } from '../validators/progress.validator';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const progressService = new ProgressService();

export const markLessonProgress = catchAsync(async (req: Request, res: Response) => {
  // The route validates the body, so a missing or non-boolean flag never
  // reaches here; it used to default to true and complete the lesson.
  const { isCompleted } = req.body as MarkProgressInput;
  const result = await progressService.markLessonProgress(
    req.params.lessonId as string,
    isCompleted,
    req.user!
  );
  return sendSuccess(res, result, 'Lesson progress updated successfully', 200);
});

export const getCourseProgress = catchAsync(async (req: Request, res: Response) => {
  const progress = await progressService.getCourseProgress(req.params.courseId as string, req.user!);
  return sendSuccess(res, progress, 'Course progress retrieved successfully', 200);
});
