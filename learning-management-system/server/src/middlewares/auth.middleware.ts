import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { UnauthorizedError } from '../utils/appError';
import { prisma } from '../config/prisma';

/**
 * The account behind the token, read fresh. A token carries the role it was
 * signed with, so a user an admin demoted kept the powers of the old role for
 * the token's whole lifetime, and a token whose account had been deleted still
 * opened the API.
 */
async function currentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Authentication token is missing or malformed', 'MISSING_TOKEN'));
  }

  const token = authHeader.substring(7);

  let payload: ReturnType<typeof verifyToken>;
  try {
    payload = verifyToken(token);
  } catch (error) {
    return next(new UnauthorizedError('Invalid or expired authentication token', 'INVALID_TOKEN'));
  }

  const user = await currentUser(payload.userId);
  if (!user) {
    return next(new UnauthorizedError('The account behind this token no longer exists', 'ACCOUNT_GONE'));
  }

  req.user = {
    userId: user.id,
    email: user.email,
    role: user.role as typeof payload.role,
  };
  next();
};

export const optionalAuthenticate = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const payload = verifyToken(token);
      const user = await currentUser(payload.userId);
      if (user) {
        req.user = {
          userId: user.id,
          email: user.email,
          role: user.role as typeof payload.role,
        };
      }
    } catch {
      // Ignore token verification errors for optional auth
    }
  }

  next();
};
