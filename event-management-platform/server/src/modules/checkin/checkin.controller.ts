import { Response, NextFunction } from 'express';
import { CheckInService } from './checkin.service';
import { checkInSchema } from './checkin.validator';
import { sendSuccess } from '../../utils/response';
import { AuthenticatedRequest } from '../../types';

export class CheckInController {
  static async checkIn(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = req.params.eventId as string;
      const validated = checkInSchema.parse(req.body);
      const result = await CheckInService.performCheckIn(eventId, validated, req.user!.id, req.user!.role);
      sendSuccess(res, result, 'Attendee checked in successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  static async getSummary(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = req.params.eventId as string;
      const summary = await CheckInService.getCheckInSummary(eventId, req.user!.id, req.user!.role);
      sendSuccess(res, summary, 'Check-in summary retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async getAttendees(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = req.params.eventId as string;
      const attendees = await CheckInService.getAttendees(eventId, req.user!.id, req.user!.role);
      sendSuccess(res, attendees, 'Event attendees list retrieved');
    } catch (error) {
      next(error);
    }
  }
}
