import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth';
import { createScheduleEventValidationSchema, updateScheduleEventValidationSchema } from '../validation/schedule.validation';
import * as scheduleService from '../services/schedule.service';

export async function getSchedule(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const dayOfWeekStr = req.query.dayOfWeek as string | undefined;
    const dayOfWeek = dayOfWeekStr !== undefined ? parseInt(dayOfWeekStr, 10) : undefined;
    const schedule = await scheduleService.getUserSchedule(userId, dayOfWeek);
    res.status(200).json({
      success: true,
      data: { schedule },
    });
  } catch (error) {
    next(error);
  }
}

export async function getScheduleEventById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const event = await scheduleService.getScheduleEventById(userId, id as string);
    res.status(200).json({
      success: true,
      data: { event },
    });
  } catch (error) {
    next(error);
  }
}

export async function createScheduleEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const validatedData = createScheduleEventValidationSchema.parse(req.body);
    const event = await scheduleService.createScheduleEvent(userId, validatedData);
    res.status(201).json({
      success: true,
      data: { event },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateScheduleEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const validatedData = updateScheduleEventValidationSchema.parse(req.body);
    const event = await scheduleService.updateScheduleEvent(userId, id as string, validatedData);
    res.status(200).json({
      success: true,
      data: { event },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteScheduleEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const result = await scheduleService.deleteScheduleEvent(userId, id as string);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
