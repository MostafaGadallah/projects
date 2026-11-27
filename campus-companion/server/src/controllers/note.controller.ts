import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth';
import { createNoteValidationSchema, updateNoteValidationSchema } from '../validation/note.validation';
import * as noteService from '../services/note.service';

export async function getNotes(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const courseId = req.query.courseId as string | undefined;
    const notes = await noteService.getUserNotes(userId, courseId);
    res.status(200).json({
      success: true,
      data: { notes },
    });
  } catch (error) {
    next(error);
  }
}

export async function getNoteById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const note = await noteService.getNoteById(userId, id as string);
    res.status(200).json({
      success: true,
      data: { note },
    });
  } catch (error) {
    next(error);
  }
}

export async function createNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validatedData = createNoteValidationSchema.parse(req.body);
    const note = await noteService.createNote(userId, validatedData);
    res.status(201).json({
      success: true,
      data: { note },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const validatedData = updateNoteValidationSchema.parse(req.body);
    const note = await noteService.updateNote(userId, id as string, validatedData);
    res.status(200).json({
      success: true,
      data: { note },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const result = await noteService.deleteNote(userId, id as string);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
