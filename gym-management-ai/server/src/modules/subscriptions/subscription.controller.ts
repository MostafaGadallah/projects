import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { subscriptionService } from './subscription.service.js';
import {
  listSubscriptionsQuerySchema,
  type CreateSubscriptionInput,
  type FreezeSubscriptionInput,
} from './subscription.schema.js';

export class SubscriptionController {
  async create(req: Request, res: Response): Promise<void> {
    const subscription = await subscriptionService.create(req.body as CreateSubscriptionInput);
    sendSuccess(res, subscription, 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listSubscriptionsQuerySchema.parse(req.query);
    const { items, meta } = await subscriptionService.list(query);
    sendPaginatedSuccess(res, items, meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await subscriptionService.getById(req.params.id as string));
  }

  async freeze(req: Request, res: Response): Promise<void> {
    const { frozenUntil } = req.body as FreezeSubscriptionInput;
    sendSuccess(res, await subscriptionService.freeze(req.params.id as string, frozenUntil));
  }

  async unfreeze(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await subscriptionService.unfreeze(req.params.id as string));
  }

  async cancel(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await subscriptionService.cancel(req.params.id as string));
  }

  async expireOverdue(_req: Request, res: Response): Promise<void> {
    sendSuccess(res, await subscriptionService.expireOverdue());
  }
}

export const subscriptionController = new SubscriptionController();
