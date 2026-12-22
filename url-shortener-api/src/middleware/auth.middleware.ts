import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ApiError } from '../utils/apiError';

export interface AuthUser {
  id: string;
  email: string;
}

export type AuthedRequest = Request & { user?: AuthUser };

interface TokenPayload {
  sub: string;
  email: string;
}

function readToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token === '' ? null : token;
}

function verify(token: string): AuthUser {
  let decoded: unknown;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  const payload = decoded as Partial<TokenPayload>;
  if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  return { id: payload.sub, email: payload.email };
}

/** Refuses the request unless it carries a valid token. */
export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  try {
    const token = readToken(req);
    if (!token) throw new ApiError(401, 'UNAUTHORIZED', 'A Bearer token is required');
    req.user = verify(token);
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Anonymous use stays allowed, but a token that is present and broken is an
 * error rather than a silent anonymous request: a typo would otherwise create
 * a link nobody owns.
 */
export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  try {
    const token = readToken(req);
    if (token) req.user = verify(token);
    next();
  } catch (error) {
    next(error);
  }
}
