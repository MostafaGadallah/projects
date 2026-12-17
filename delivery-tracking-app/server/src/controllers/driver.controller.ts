import { Request, Response, NextFunction } from 'express';
import { DriverService } from '../services/driver.service';
import { DeliveryService } from '../services/delivery.service';
import { sendSuccess } from '../utils/response';
import { publishTrackingUpdate } from '../realtime/tracking';

export class DriverController {
  static async getAssignedDeliveries(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const driverUserId = req.user!.userId;
      const status = req.query.status as string | undefined;
      const deliveries = await DriverService.getDriverDeliveries(driverUserId, status);
      sendSuccess(res, deliveries, 'Assigned deliveries fetched successfully');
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

  static async acceptAssignment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const driverUserId = req.user!.userId;
      const result = await DriverService.respondToAssignment(deliveryId, driverUserId, 'ACCEPT');
      sendSuccess(res, result, 'Assignment accepted successfully');
    } catch (error) {
      next(error);
    }
  }

  static async rejectAssignment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const driverUserId = req.user!.userId;
      const result = await DriverService.respondToAssignment(deliveryId, driverUserId, 'REJECT');
      sendSuccess(res, result, 'Assignment rejected successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const updatedDelivery = await DeliveryService.updateDeliveryStatus(deliveryId, req.body, req.user!);
      sendSuccess(res, updatedDelivery, 'Delivery status updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async submitTracking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.id);
      const driverUserId = req.user!.userId;
      const trackingEvent = await DriverService.addTrackingEvent(deliveryId, driverUserId, req.body);

      // Anyone watching this delivery sees the courier move without polling.
      publishTrackingUpdate({
        deliveryId: trackingEvent.deliveryId,
        trackingNumber: trackingEvent.delivery.trackingNumber,
        status: trackingEvent.status ?? 'UNKNOWN',
        latitude: trackingEvent.latitude ?? null,
        longitude: trackingEvent.longitude ?? null,
        note: trackingEvent.note ?? null,
        createdAt: new Date(trackingEvent.recordedAt).toISOString(),
      });

      sendSuccess(res, trackingEvent, 'Tracking update submitted successfully', 201);
    } catch (error) {
      next(error);
    }
  }
}
