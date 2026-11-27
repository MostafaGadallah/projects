import { Request, Response, NextFunction } from 'express';
import { analyticsService, AnalyticsService } from '../services/analytics.service';
import { analyticsQuerySchema } from '../validators/analytics.validator';
import { paginationQuerySchema } from '../validators/pagination.validator';
import { sendSuccess } from '../utils/response';

export class AnalyticsController {
  constructor(private service: AnalyticsService = analyticsService) {}

  getEndpointStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const statusData = await this.service.getEndpointStatus(id);
      sendSuccess(res, statusData);
    } catch (error) {
      next(error);
    }
  };

  getEndpointStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { range } = analyticsQuerySchema.parse(req.query);
      const stats = await this.service.getEndpointStats(id, range);
      sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  };

  getEndpointFailures = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { page, limit } = paginationQuerySchema.parse(req.query);
      const failures = await this.service.getEndpointFailures(id, page, limit);
      sendSuccess(res, failures);
    } catch (error) {
      next(error);
    }
  };

  getGlobalOverview = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const overview = await this.service.getGlobalOverview();
      sendSuccess(res, overview);
    } catch (error) {
      next(error);
    }
  };
}

export const analyticsController = new AnalyticsController();
