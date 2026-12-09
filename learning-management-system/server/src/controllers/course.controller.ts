import { Request, Response } from 'express';
import { CourseService } from '../services/course.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';
import { ValidationError } from '../utils/appError';

const courseService = new CourseService();

export const getCourses = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as any;
  const result = await courseService.getCourses(
    {
      page: query.page || 1,
      limit: query.limit || 10,
      search: query.search,
      categoryId: query.categoryId,
      isPublished: query.isPublished,
    },
    req.user
  );

  return sendSuccess(res, result.items, 'Courses retrieved successfully', 200, {
    page: result.page,
    limit: result.limit,
    total: result.total,
    totalPages: result.totalPages,
  });
});

export const getCourseById = catchAsync(async (req: Request, res: Response) => {
  const course = await courseService.getCourseById(req.params.id as string, req.user);
  return sendSuccess(res, course, 'Course details retrieved successfully', 200);
});

export const createCourse = catchAsync(async (req: Request, res: Response) => {
  const course = await courseService.createCourse(req.body, req.user!);
  return sendSuccess(res, course, 'Course created successfully', 201);
});

export const updateCourse = catchAsync(async (req: Request, res: Response) => {
  const course = await courseService.updateCourse(req.params.id as string, req.body, req.user!);
  return sendSuccess(res, course, 'Course updated successfully', 200);
});

export const deleteCourse = catchAsync(async (req: Request, res: Response) => {
  await courseService.deleteCourse(req.params.id as string, req.user!);
  return sendSuccess(res, null, 'Course deleted successfully', 200);
});

export const togglePublish = catchAsync(async (req: Request, res: Response) => {
  const isPublished = (req.body ?? {}).isPublished;
  if (typeof isPublished !== 'boolean') {
    // A PATCH without a body used to crash the handler; say what is wrong instead.
    throw new ValidationError('isPublished: a boolean is required', [
      { path: ['isPublished'], message: 'a boolean is required' },
    ]);
  }
  const course = await courseService.togglePublishStatus(req.params.id as string, isPublished, req.user!);
  return sendSuccess(res, course, `Course ${isPublished ? 'published' : 'unpublished'} successfully`, 200);
});
