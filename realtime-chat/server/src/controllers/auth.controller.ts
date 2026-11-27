import { Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';

export const authController = {
  register: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, email, password } = req.body;
      const result = await authService.register({ name, email, password });
      sendSuccess(res, result, 'User registered successfully', 201);
    } catch (error) {
      next(error);
    }
  },

  login: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body;
      const result = await authService.login({ email, password });
      sendSuccess(res, result, 'Login successful');
    } catch (error) {
      next(error);
    }
  },

  logout: async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    // JWT client-side logout token invalidation endpoint for API consistency
    sendSuccess(res, null, 'Logged out successfully');
  },

  getMe: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.id;
      const user = await authService.getMe(userId);
      sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  },

  getUsers: async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const currentUserId = req.user!.id;
      const users = await authService.getAllUsers(currentUserId);
      sendSuccess(res, users);
    } catch (error) {
      next(error);
    }
  },
};
