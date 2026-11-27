import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from './errors';
import { AuthUser } from '../types/express';

export const signToken = (payload: AuthUser): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

export const verifyToken = (token: string): AuthUser => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    return decoded;
  } catch (_error) {
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
};
