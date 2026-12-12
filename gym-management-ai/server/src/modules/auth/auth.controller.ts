import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/response.js';
import { authService } from './auth.service.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    const user = await authService.register(req.body as RegisterInput);
    sendSuccess(res, user, 201);
  }

  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body as LoginInput, req.ip);
    sendSuccess(res, result);
  }

  async me(req: Request, res: Response): Promise<void> {
    const user = await authService.getById(req.user!.userId);
    sendSuccess(res, user);
  }

  async listUsers(_req: Request, res: Response): Promise<void> {
    sendSuccess(res, await authService.listUsers());
  }
}

export const authController = new AuthController();
