import { Request, Response, NextFunction } from "express";
import * as applicationService from "../services/application.service";

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const application = await applicationService.createApplication(req.user!.userId, req.body);
    res.status(201).json({
      success: true,
      data: application,
    });
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await applicationService.getApplications(req.user!.userId, req.query);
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
    const appId = req.params.id as string;
    const application = await applicationService.getApplicationById(req.user!.userId, appId);
    res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const appId = req.params.id as string;
    const updated = await applicationService.updateApplication(req.user!.userId, appId, req.body);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

export async function changeStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const appId = req.params.id as string;
    const updated = await applicationService.changeApplicationStatus(
      req.user!.userId,
      appId,
      req.body
    );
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
    const appId = req.params.id as string;
    const result = await applicationService.deleteApplication(req.user!.userId, appId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
