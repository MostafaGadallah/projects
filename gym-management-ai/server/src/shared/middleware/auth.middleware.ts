import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../../config/env.js';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import type { JwtPayload } from '../types/index.js';
import type { UserRole } from '../constants/index.js';

function readBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

/** Rejects the request unless it carries a valid access token. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = readBearerToken(req);
  if (!token) {
    throw new UnauthorizedError('Authentication token required', 'TOKEN_REQUIRED');
  }

  try {
    const payload = jwt.verify(token, getEnv().JWT_ACCESS_SECRET) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    throw new UnauthorizedError('Invalid or expired authentication token', 'TOKEN_INVALID');
  }
}

/** Rejects the request unless the token's role is one of the allowed roles. */
export function authorize(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication token required', 'TOKEN_REQUIRED');
    }
    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError(
        `This route needs one of: ${roles.join(', ')}`,
        'ROLE_FORBIDDEN'
      );
    }
    next();
  };
}
