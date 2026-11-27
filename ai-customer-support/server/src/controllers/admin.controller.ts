import { Response, NextFunction } from "express";
import { RequestWithUser, UserRole, UserStatus } from "../types";
import { adminService } from "../services/admin.service";
import { z } from "zod";

const updateStatusSchema = z.object({
  status: z.nativeEnum(UserStatus),
});

const updateRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
});

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
}

export class AdminController {
  public getUsers = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const role = req.query.role as UserRole;
      const search = req.query.search as string;

      const result = await adminService.getUsers(req.user!, { page, limit, role, search });
      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  public getUserById = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const userId = getParam(req.params.id);
      const user = await adminService.getUserById(req.user!, userId);
      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateUserStatus = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const userId = getParam(req.params.id);
      const { status } = updateStatusSchema.parse(req.body);
      const updated = await adminService.updateUserStatus(req.user!, userId, status);
      res.status(200).json({
        success: true,
        message: `User status updated to ${status}`,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateUserRole = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const userId = getParam(req.params.id);
      const { role } = updateRoleSchema.parse(req.body);
      const updated = await adminService.updateUserRole(req.user!, userId, role);
      res.status(200).json({
        success: true,
        message: `User role updated to ${role}`,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public getAIUsage = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const stats = await adminService.getAIUsageStats(req.user!);
      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  };

  public getAnalytics = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const analytics = await adminService.getSystemAnalytics(req.user!);
      res.status(200).json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const adminController = new AdminController();
