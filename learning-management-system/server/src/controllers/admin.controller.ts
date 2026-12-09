import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';
import { Role } from '../domain/enums';

const adminService = new AdminService();

export const getPlatformStats = catchAsync(async (req: Request, res: Response) => {
  const stats = await adminService.getPlatformStats();
  return sendSuccess(res, stats, 'Platform statistics retrieved successfully', 200);
});

export const getUsers = catchAsync(async (req: Request, res: Response) => {
  const query = req.query as any;
  const result = await adminService.getUsers({
    page: query.page ? parseInt(query.page as string, 10) : 1,
    limit: query.limit ? parseInt(query.limit as string, 10) : 10,
    search: query.search as string,
    role: query.role as Role,
  });

  return sendSuccess(res, result.items, 'Users retrieved successfully', 200, {
    page: result.page,
    limit: result.limit,
    total: result.total,
    totalPages: result.totalPages,
  });
});

export const updateUserRole = catchAsync(async (req: Request, res: Response) => {
  const { role } = req.body;
  const updatedUser = await adminService.updateUserRole(req.params.id as string, role);
  return sendSuccess(res, updatedUser, `User role updated to ${role} successfully`, 200);
});
