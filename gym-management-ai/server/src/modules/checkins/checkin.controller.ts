import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { checkInService } from './checkin.service.js';
import { listCheckInsQuerySchema, type CreateCheckInInput } from './checkin.schema.js';

export class CheckInController {
  async create(req: Request, res: Response): Promise<void> {
    const checkIn = await checkInService.create(req.body as CreateCheckInInput);
    sendSuccess(res, checkIn, 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listCheckInsQuerySchema.parse(req.query);
    const { items, meta } = await checkInService.list(query);
    sendPaginatedSuccess(res, items, meta);
  }
}

export const checkInController = new CheckInController();
