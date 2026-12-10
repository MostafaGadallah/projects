import { Response, NextFunction } from 'express';
import { AnalyticsService } from '../services/analytics.service';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest } from '../types';
import { parsePositiveInt, parseOptionalInt, parseDateFilter } from '../utils/query';

const analyticsService = new AnalyticsService();

export class AnalyticsController {
  async getProjectLogs(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const page = parsePositiveInt(req.query.page, 1);
      const limit = parsePositiveInt(req.query.limit, 50, 200);

      const params = {
        projectId: req.params.id,
        from: parseDateFilter(req.query.from, 'from'),
        to: parseDateFilter(req.query.to, 'to'),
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
      const from = parseDateFilter(req.query.from, 'from');
      const to = parseDateFilter(req.query.to, 'to');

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
