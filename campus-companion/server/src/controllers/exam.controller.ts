import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth';
import { createExamValidationSchema, updateExamValidationSchema } from '../validation/exam.validation';
import * as examService from '../services/exam.service';

export async function getExams(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const courseId = req.query.courseId as string | undefined;
    const exams = await examService.getUserExams(userId, courseId);
    res.status(200).json({
      success: true,
      data: { exams },
    });
  } catch (error) {
    next(error);
  }
}

export async function getExamById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const exam = await examService.getExamById(userId, id as string);
    res.status(200).json({
      success: true,
      data: { exam },
    });
  } catch (error) {
    next(error);
  }
}

export async function createExam(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validatedData = createExamValidationSchema.parse(req.body);
    const exam = await examService.createExam(userId, validatedData);
    res.status(201).json({
      success: true,
      data: { exam },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateExam(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const validatedData = updateExamValidationSchema.parse(req.body);
    const exam = await examService.updateExam(userId, id as string, validatedData);
    res.status(200).json({
      success: true,
      data: { exam },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteExam(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const result = await examService.deleteExam(userId, id as string);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
