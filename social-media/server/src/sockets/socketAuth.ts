import { Socket } from 'socket.io';
import { verifyToken } from '../utils/jwt';
import { AuthUser } from '../types/express';

export interface AuthenticatedSocket extends Socket {
  user?: AuthUser;
}

export const socketAuthMiddleware = (
  socket: AuthenticatedSocket,
  next: (err?: Error) => void
) => {
  const token =
    socket.handshake.auth?.token ||
    socket.handshake.headers?.authorization?.replace('Bearer ', '');

  if (!token) {
    return next(new Error('Authentication error: Token missing'));
  }

  try {
    const payload = verifyToken(token);
    socket.user = payload;
    next();
  } catch (_err) {
    return next(new Error('Authentication error: Invalid token'));
  }
};
