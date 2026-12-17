import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { progressService } from './progress.service.js';
import { listMeasurementsQuerySchema, type CreateMeasurementInput } from './progress.schema.js';

export class ProgressController {
  async create(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await progressService.create(req.body as CreateMeasurementInput), 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listMeasurementsQuerySchema.parse(req.query);
    const { items, meta } = await progressService.list(req.params.memberId as string, query);
    sendPaginatedSuccess(res, items, meta);
  }

  async trend(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await progressService.trend(req.params.memberId as string));
  }
}

export const progressController = new ProgressController();
