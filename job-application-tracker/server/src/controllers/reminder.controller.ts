import { Request, Response, NextFunction } from "express";
import * as reminderService from "../services/reminder.service";

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const reminder = await reminderService.createReminder(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await reminderService.getReminders(req.user!.userId, req.query);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const reminderId = req.params.id as string;
    const updated = await reminderService.updateReminder(req.user!.userId, reminderId, req.body);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

export async function dismiss(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const reminderId = req.params.id as string;
    const updated = await reminderService.dismissReminder(req.user!.userId, reminderId);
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
    const reminderId = req.params.id as string;
    const result = await reminderService.deleteReminder(req.user!.userId, reminderId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
