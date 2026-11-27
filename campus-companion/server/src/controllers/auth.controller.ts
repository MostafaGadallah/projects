import { Request, Response, NextFunction } from 'express';
import { registerValidationSchema, loginValidationSchema } from '../validation/auth.validation';
import * as authService from '../services/auth.service';
import { AuthenticatedRequest } from '../types/auth';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const validatedData = registerValidationSchema.parse(req.body);
    const result = await authService.registerUser(validatedData);

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const validatedData = loginValidationSchema.parse(req.body);
    const result = await authService.loginUser(validatedData);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user?.id) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    const user = await authService.getUserById(req.user.id);
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
}
