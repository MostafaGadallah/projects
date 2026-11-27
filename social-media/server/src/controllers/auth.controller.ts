import { Request, Response } from 'express';
import { authService, AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class AuthController {
  constructor(private service: AuthService = authService) {}

  register = async (req: Request, res: Response) => {
    const result = await this.service.register(req.body);
    return sendSuccess(res, result, 201);
  };

  login = async (req: Request, res: Response) => {
    const result = await this.service.login(req.body);
    return sendSuccess(res, result, 200);
  };

  logout = async (_req: Request, res: Response) => {
    return sendSuccess(
      res,
      { message: 'Logged out successfully. Please remove the Bearer token on the client side.' },
      200
    );
  };

  me = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('User not authenticated');
    }
    const user = await this.service.me(req.user.id);
    return sendSuccess(res, { user }, 200);
  };
}

export const authController = new AuthController();
