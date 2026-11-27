import { Response, NextFunction } from 'express';
import { TicketsService } from './tickets.service';
import { validateTicketSchema } from './tickets.validator';
import { sendSuccess } from '../../utils/response';
import { AuthenticatedRequest } from '../../types';

export class TicketsController {
  static async getMyTickets(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const tickets = await TicketsService.getMyTickets(req.user!.id);
      sendSuccess(res, tickets, 'User tickets retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const ticket = await TicketsService.getById(
        req.params.id as string,
        req.user!.id,
        req.user!.role
      );
      sendSuccess(res, ticket, 'Ticket retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  static async validateTicket(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = validateTicketSchema.parse(req.body);
      const result = await TicketsService.validateTicket(validated, req.user!.id, req.user!.role);
      sendSuccess(res, result, 'Ticket validation result');
    } catch (error) {
      next(error);
    }
  }
}
