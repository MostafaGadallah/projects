import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../../config/env.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error.js';
import type { JwtPayload } from '../types/index.js';
import type { UserRole } from '../constants/index.js';

function readBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

/**
 * Rejects the request unless it carries a valid access token for an account
 * that still exists and is still active.
 *
 * The token alone is not enough: a deactivated or deleted account kept its
 * access until the token expired, and a role change only took effect at the
 * next login. The role used for authorization is therefore read from the
 * database, not from the token.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = readBearerToken(req);
  if (!token) {
    throw new UnauthorizedError('Authentication token required', 'TOKEN_REQUIRED');
  }

  let payload: JwtPayload;
  try {
    payload = jwt.verify(token, getEnv().JWT_ACCESS_SECRET) as JwtPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired authentication token', 'TOKEN_INVALID');
  }

  const user = await getPrismaClient().user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, role: true, isActive: true },
  });

  if (!user) {
    throw new UnauthorizedError('The account in this token no longer exists', 'ACCOUNT_GONE');
  }

  if (!user.isActive) {
    throw new ForbiddenError('This account has been deactivated', 'ACCOUNT_INACTIVE');
  }

  req.user = { userId: user.id, email: user.email, role: user.role as UserRole };
  next();
}

/** Rejects the request unless the signed-in account's role is allowed. */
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
