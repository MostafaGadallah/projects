import { Request, Response, NextFunction } from "express";
import * as analyticsService from "../services/analytics.service";

export async function summary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await analyticsService.getAnalyticsSummary(req.user!.userId);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}
