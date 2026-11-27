import { Request, Response, NextFunction } from "express";
import * as activityService from "../services/activity.service";

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await activityService.getUserActivities(req.user!.userId, req.query);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
