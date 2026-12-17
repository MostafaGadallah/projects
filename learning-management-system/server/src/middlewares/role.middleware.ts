import { Request, Response, NextFunction } from 'express';
import { Role } from '../domain/enums';
import { ForbiddenError, UnauthorizedError } from '../utils/appError';

export const requireRole = (...allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('User authentication required', 'UNAUTHENTICATED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          `User role '${req.user.role}' is not authorized to access this resource`,
          'INSUFFICIENT_PERMISSIONS'
        )
      );
    }

    next();
  };
};
