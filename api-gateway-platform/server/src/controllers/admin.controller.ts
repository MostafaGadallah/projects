import { Response, NextFunction } from 'express';
import { AdminService } from '../services/admin.service';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest } from '../types';
import { parsePositiveInt } from '../utils/query';

const adminService = new AdminService();

export class AdminController {
  async getUsers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parsePositiveInt(req.query.page, 1);
      const limit = parsePositiveInt(req.query.limit, 50, 200);
      const result = await adminService.getAllUsers(page, limit);
      sendSuccess(res, { users: result.users }, 200, result.pagination);
    } catch (error) {
      next(error);
    }
  }

  async updateUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body;
      const user = await adminService.updateUserStatus(req.params.id, status);
      sendSuccess(res, { user, message: `User status updated to ${status}` }, 200);
    } catch (error) {
      next(error);
    }
  }

  async getProjects(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parsePositiveInt(req.query.page, 1);
      const limit = parsePositiveInt(req.query.limit, 50, 200);
      const result = await adminService.getAllProjects(page, limit);
      sendSuccess(res, { projects: result.projects }, 200, result.pagination);
    } catch (error) {
      next(error);
    }
  }

  async getRecentRequests(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = parsePositiveInt(req.query.page, 1);
      const limit = parsePositiveInt(req.query.limit, 50, 200);
      const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
      const status = req.query.status !== undefined ? Number(req.query.status) : undefined;

      if (status !== undefined && (!Number.isInteger(status) || status < 100 || status > 599)) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'status must be an HTTP status code' },
        });
        return;
      }

      const result = await adminService.getRecentRequests(page, limit, projectId, status);
      sendSuccess(res, { requests: result.requests }, 200, result.pagination);
    } catch (error) {
      next(error);
    }
  }

  async getGlobalAnalytics(_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const analytics = await adminService.getGlobalAnalytics();
      sendSuccess(res, analytics, 200);
    } catch (error) {
      next(error);
    }
  }
}
