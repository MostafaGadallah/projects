import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const authService = new AuthService();

export const register = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);
  return sendSuccess(res, result, 'User registered successfully', 201);
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  return sendSuccess(res, result, 'User authenticated successfully', 200);
});

export const getCurrentUser = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.getCurrentUser(req.user!.userId);
  return sendSuccess(res, user, 'Current user profile retrieved', 200);
});
