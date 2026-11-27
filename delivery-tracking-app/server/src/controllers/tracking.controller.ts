import { Request, Response, NextFunction } from 'express';
import { TrackingService } from '../services/tracking.service';
import { sendSuccess } from '../utils/response';

export class TrackingController {
  static async getTrackingInfo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const trackingNumber = String(req.params.trackingNumber);
      const trackingInfo = await TrackingService.getTrackingInfoByTrackingNumber(trackingNumber);
      sendSuccess(res, trackingInfo, 'Tracking information retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}
