import { Request, Response, NextFunction } from 'express';
import { EventsService } from './events.service';
import { createEventSchema, updateEventSchema, queryEventsSchema } from './events.validator';
import { sendSuccess } from '../../utils/response';
import { AuthenticatedRequest } from '../../types';

export class EventsController {
  static async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = createEventSchema.parse(req.body);
      const event = await EventsService.create(req.user!.id, validated);
      sendSuccess(res, event, 'Event created as DRAFT', 201);
    } catch (error) {
      next(error);
    }
  }

  static async listPublic(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validatedQuery = queryEventsSchema.parse(req.query);
      const result = await EventsService.listPublic(validatedQuery);
      sendSuccess(res, result, 'Public events retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async listMyEvents(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const events = await EventsService.listMyEvents(req.user!.id);
      sendSuccess(res, events, 'My events retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await EventsService.getById(req.params.id as string, req.user);
      sendSuccess(res, event, 'Event retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async update(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = updateEventSchema.parse(req.body);
      const event = await EventsService.update(
        req.params.id as string,
        req.user!.id,
        req.user!.role,
        validated
      );
      sendSuccess(res, event, 'Event updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async publish(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await EventsService.publish(req.params.id as string, req.user!.id, req.user!.role);
      sendSuccess(res, event, 'Event published successfully');
    } catch (error) {
      next(error);
    }
  }

  static async cancel(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await EventsService.cancel(req.params.id as string, req.user!.id, req.user!.role);
      sendSuccess(res, event, 'Event cancelled successfully');
    } catch (error) {
      next(error);
    }
  }
}
