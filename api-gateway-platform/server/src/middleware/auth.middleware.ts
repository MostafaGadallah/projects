import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticatedRequest, JwtPayload } from '../types';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { UserRepository } from '../repositories/user.repository';

const userRepository = new UserRepository();

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Authentication token required', 'MISSING_TOKEN');
    }

    const token = authHeader.split(' ')[1];
    let decoded: JwtPayload;

    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch (err) {
      throw new UnauthorizedError('Invalid or expired authentication token', 'INVALID_TOKEN');
    }

    const user = await userRepository.findById(decoded.userId);
    if (!user) {
      throw new UnauthorizedError('User account not found', 'USER_NOT_FOUND');
    }

    if (user.status === 'SUSPENDED') {
      throw new ForbiddenError('User account has been suspended', 'USER_SUSPENDED');
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role as any,
    };

    next();
  } catch (error) {
    next(error);
  }
};
