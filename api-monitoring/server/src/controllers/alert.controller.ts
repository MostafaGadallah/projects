import { Request, Response, NextFunction } from 'express';
import { alertService, AlertService } from '../services/alert.service';
import { paginationQuerySchema } from '../validators/pagination.validator';
import { sendSuccess } from '../utils/response';

export class AlertController {
  constructor(private service: AlertService = alertService) {}

  getAlerts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit } = paginationQuerySchema.parse(req.query);
      const alerts = await this.service.getAlerts(page, limit);
      sendSuccess(res, alerts);
    } catch (error) {
      next(error);
    }
  };

  getEndpointAlerts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { page, limit } = paginationQuerySchema.parse(req.query);
      const alerts = await this.service.getEndpointAlerts(id, page, limit);
      sendSuccess(res, alerts);
    } catch (error) {
      next(error);
    }
  };
}

export const alertController = new AlertController();
