import { Response, NextFunction } from 'express';
import { AnalyticsService } from '../services/analytics.service';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest } from '../types';
import { parsePositiveInt, parseOptionalInt, parseOptionalDate } from '../utils/query';

const analyticsService = new AnalyticsService();

export class AnalyticsController {
  async getProjectLogs(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const page = parsePositiveInt(req.query.page, 1);
      const limit = parsePositiveInt(req.query.limit, 50, 200);

      const params = {
        projectId: req.params.id,
        from: parseOptionalDate(req.query.from),
        to: parseOptionalDate(req.query.to),
        status: parseOptionalInt(req.query.status),
        method: req.query.method ? (req.query.method as string) : undefined,
        apiKeyId: req.query.apiKeyId ? (req.query.apiKeyId as string) : undefined,
        skip: (page - 1) * limit,
        take: limit,
      };

      const result = await analyticsService.getProjectLogs(params, req.user!.userId, isAdmin);

      sendSuccess(res, { logs: result.logs }, 200, {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      });
    } catch (error) {
      next(error);
    }
  }

  async getProjectUsageSummary(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const from = req.query.from ? new Date(req.query.from as string) : undefined;
      const to = req.query.to ? new Date(req.query.to as string) : undefined;

      const summary = await analyticsService.getProjectAnalyticsSummary(
        req.params.id,
        req.user!.userId,
        from,
        to,
        isAdmin
      );

      sendSuccess(res, summary, 200);
    } catch (error) {
      next(error);
    }
  }
}
