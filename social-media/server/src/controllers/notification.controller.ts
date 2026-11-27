import { Request, Response } from 'express';
import { notificationService, NotificationService } from '../services/notification.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class NotificationController {
  constructor(private service: NotificationService = notificationService) {}

  getNotifications = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const { notifications, pagination } = await this.service.getUserNotifications(req.user.id, page, limit);
    return sendSuccess(res, notifications, 200, pagination);
  };

  markAsRead = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const notificationId = req.params.id as string;
    const result = await this.service.markAsRead(notificationId, req.user.id);
    return sendSuccess(res, result, 200);
  };

  markAllAsRead = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const result = await this.service.markAllAsRead(req.user.id);
    return sendSuccess(res, result, 200);
  };
}

export const notificationController = new NotificationController();
