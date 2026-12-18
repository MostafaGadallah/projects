import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth';
import { createAssignmentValidationSchema, updateAssignmentValidationSchema } from '../validation/assignment.validation';
import * as assignmentService from '../services/assignment.service';

export async function getAssignments(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const courseId = req.query.courseId as string | undefined;
    const assignments = await assignmentService.getUserAssignments(userId, courseId);
    res.status(200).json({
      success: true,
      data: { assignments },
    });
  } catch (error) {
    next(error);
  }
}

export async function getAssignmentById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const assignment = await assignmentService.getAssignmentById(userId, id as string);
    res.status(200).json({
      success: true,
      data: { assignment },
    });
  } catch (error) {
    next(error);
  }
}

export async function createAssignment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validatedData = createAssignmentValidationSchema.parse(req.body);
    const assignment = await assignmentService.createAssignment(userId, validatedData);
    res.status(201).json({
      success: true,
      data: { assignment },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateAssignment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const validatedData = updateAssignmentValidationSchema.parse(req.body);
    const assignment = await assignmentService.updateAssignment(userId, id as string, validatedData);
    res.status(200).json({
      success: true,
      data: { assignment },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteAssignment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const result = await assignmentService.deleteAssignment(userId, id as string);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
