import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';
import { Role } from '../domain/enums';
import { AdminUserQuery } from '../validators/admin.validator';

const adminService = new AdminService();

export const getPlatformStats = catchAsync(async (req: Request, res: Response) => {
  const stats = await adminService.getPlatformStats();
  return sendSuccess(res, stats, 'Platform statistics retrieved successfully', 200);
});

export const getUsers = catchAsync(async (req: Request, res: Response) => {
  // validateQuery has already parsed and replaced req.query.
  const query = req.query as unknown as AdminUserQuery;
  const result = await adminService.getUsers(query);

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
