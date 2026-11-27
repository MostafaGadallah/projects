import { Request, Response, NextFunction } from "express";
import * as noteService from "../services/note.service";

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const note = await noteService.createNote(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await noteService.getNotes(req.user!.userId, req.query);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const noteId = req.params.id as string;
    const note = await noteService.getNoteById(req.user!.userId, noteId);
    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const noteId = req.params.id as string;
    const updated = await noteService.updateNote(req.user!.userId, noteId, req.body);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const noteId = req.params.id as string;
    const result = await noteService.deleteNote(req.user!.userId, noteId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
