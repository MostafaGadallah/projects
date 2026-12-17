import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { workoutPlanService } from './workout-plan.service.js';
import { listPlansQuerySchema, type GeneratePlanInput } from './workout-plan.schema.js';

export class WorkoutPlanController {
  async generate(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await workoutPlanService.generate(req.body as GeneratePlanInput), 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listPlansQuerySchema.parse(req.query);
    const { items, meta } = await workoutPlanService.list(query);
    sendPaginatedSuccess(res, items, meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await workoutPlanService.getById(req.params.id as string));
  }

  async approve(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await workoutPlanService.approve(req.params.id as string));
  }
}

export const workoutPlanController = new WorkoutPlanController();
