import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { coachService } from './coach.service.js';
import { listAssignmentsQuerySchema, type AssignCoachInput } from './coach.schema.js';

export class CoachController {
  async assign(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await coachService.assign(req.body as AssignCoachInput), 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listAssignmentsQuerySchema.parse(req.query);
    const { items, meta } = await coachService.list(query);
    sendPaginatedSuccess(res, items, meta);
  }

  async end(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await coachService.end(req.params.id as string));
  }
}

export const coachController = new CoachController();
