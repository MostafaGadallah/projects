import { Response, NextFunction } from 'express';
import { RegistrationsService } from './registrations.service';
import { sendSuccess } from '../../utils/response';
import { AuthenticatedRequest } from '../../types';

export class RegistrationsController {
  static async register(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = (req.params.eventId || req.body.eventId) as string;
      const result = await RegistrationsService.registerForEvent(req.user!.id, eventId);
      sendSuccess(res, result, 'Registered for event successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async cancel(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId = (req.params.eventId || req.body.eventId) as string;
      const result = await RegistrationsService.cancelRegistration(req.user!.id, eventId);
      sendSuccess(res, result, 'Registration cancelled successfully');
    } catch (error) {
      next(error);
    }
  }

  static async myRegistrations(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const registrations = await RegistrationsService.listMyRegistrations(req.user!.id);
      sendSuccess(res, registrations, 'User registrations retrieved');
    } catch (error) {
      next(error);
    }
  }
}
