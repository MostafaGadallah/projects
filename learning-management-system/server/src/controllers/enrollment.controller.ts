import { Request, Response } from 'express';
import { EnrollmentService } from '../services/enrollment.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const enrollmentService = new EnrollmentService();

export const enrollInCourse = catchAsync(async (req: Request, res: Response) => {
  const enrollment = await enrollmentService.enrollInCourse(req.params.courseId as string, req.user!);
  return sendSuccess(res, enrollment, 'Successfully enrolled in course', 201);
});

export const getMyEnrollments = catchAsync(async (req: Request, res: Response) => {
  const enrollments = await enrollmentService.getMyEnrollments(req.user!.userId);
  return sendSuccess(res, enrollments, 'User enrollments retrieved successfully', 200);
});
