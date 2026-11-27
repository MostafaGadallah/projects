import { Request, Response, NextFunction } from "express";
import * as interviewService from "../services/interview.service";

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const interview = await interviewService.createInterview(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      data: interview,
    });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await interviewService.getInterviews(req.user!.userId, req.query);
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
    const interviewId = req.params.id as string;
    const interview = await interviewService.getInterviewById(req.user!.userId, interviewId);
    res.status(200).json({
      success: true,
      data: interview,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const interviewId = req.params.id as string;
    const updated = await interviewService.updateInterview(req.user!.userId, interviewId, req.body);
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
    const interviewId = req.params.id as string;
    const result = await interviewService.deleteInterview(req.user!.userId, interviewId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
