import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth';
import { createCourseValidationSchema, updateCourseValidationSchema } from '../validation/course.validation';
import * as courseService from '../services/course.service';

export async function getCourses(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const courses = await courseService.getUserCourses(userId);
    res.status(200).json({
      success: true,
      data: { courses },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCourseById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const course = await courseService.getCourseById(userId, id as string);
    res.status(200).json({
      success: true,
      data: { course },
    });
  } catch (error) {
    next(error);
  }
}

export async function createCourse(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validatedData = createCourseValidationSchema.parse(req.body);
    const course = await courseService.createCourse(userId, validatedData);
    res.status(201).json({
      success: true,
      data: { course },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCourse(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const validatedData = updateCourseValidationSchema.parse(req.body);
    const course = await courseService.updateCourse(userId, id as string, validatedData);
    res.status(200).json({
      success: true,
      data: { course },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCourse(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const result = await courseService.deleteCourse(userId, id as string);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function enroll(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const enrollment = await courseService.enrollUserInCourse(userId, id as string);
    res.status(200).json({
      success: true,
      data: { enrollment },
    });
  } catch (error) {
    next(error);
  }
}

export async function unenroll(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const result = await courseService.unenrollUserFromCourse(userId, id as string);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
