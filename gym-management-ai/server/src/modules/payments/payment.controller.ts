import type { Request, Response } from 'express';
import { sendPaginatedSuccess, sendSuccess } from '../../shared/utils/response.js';
import { paymentService } from './payment.service.js';
import { listPaymentsQuerySchema, type CreatePaymentInput } from './payment.schema.js';

export class PaymentController {
  async create(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await paymentService.create(req.body as CreatePaymentInput), 201);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = listPaymentsQuerySchema.parse(req.query);
    const { items, meta } = await paymentService.list(query);
    sendPaginatedSuccess(res, items, meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await paymentService.getById(req.params.id as string));
  }

  async refund(req: Request, res: Response): Promise<void> {
    sendSuccess(res, await paymentService.refund(req.params.id as string));
  }
}

export const paymentController = new PaymentController();
