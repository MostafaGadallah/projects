import { Request, Response, NextFunction } from 'express';
import { DeliveryService } from '../services/delivery.service';
import { sendSuccess } from '../utils/response';
import { deliveryListQuerySchema } from '../validators/delivery.validator';

export class DeliveryController {
  static async createDelivery(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = req.user!.userId;
      const delivery = await DeliveryService.createDelivery(customerId, req.body);
      sendSuccess(res, delivery, 'Delivery request created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getDeliveries(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = req.user!.userId;
      const query = deliveryListQuerySchema.parse(req.query);
      const status = query.status;
      const page = query.page ? parseInt(query.page, 10) : undefined;
      const limit = query.limit ? parseInt(query.limit, 10) : undefined;

      const result = await DeliveryService.getCustomerDeliveries(customerId, { status, page, limit });
      sendSuccess(res, result.deliveries, 'Deliveries fetched successfully', 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  static async getDeliveryById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const delivery = await DeliveryService.getDeliveryById(deliveryId, req.user!);
      sendSuccess(res, delivery, 'Delivery details fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  static async cancelDelivery(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const note = req.body?.note || 'Cancelled by customer';
      const updated = await DeliveryService.updateDeliveryStatus(
        deliveryId,
        { status: 'CANCELLED', note },
        req.user!
      );
      sendSuccess(res, updated, 'Delivery cancelled successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const updated = await DeliveryService.updateDeliveryStatus(deliveryId, req.body, req.user!);
      sendSuccess(res, updated, 'Delivery status updated successfully');
    } catch (error) {
      next(error);
    }
  }
}
