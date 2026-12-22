import { NextFunction, Request, Response } from 'express';
import { authService, AuthService } from '../services/auth.service';
import { AuthedRequest } from '../middleware/auth.middleware';
import { ApiResponse } from '../types/api.types';

export class AuthController {
  constructor(private service: AuthService = authService) {}

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body ?? {};
      const result = await this.service.register(String(email ?? ''), String(password ?? ''));
      const response: ApiResponse = { success: true, data: result };
      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body ?? {};
      const result = await this.service.login(String(email ?? ''), String(password ?? ''));
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  public me = async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.service.getById(req.user!.id);
      const response: ApiResponse = { success: true, data: { user } };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}

export const authController = new AuthController();
