import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { JwtPayload } from '../types';
import { AuthenticatedSocket } from './types';

export const socketAuthMiddleware = async (
  socket: AuthenticatedSocket,
  next: (err?: Error) => void
): Promise<void> => {
  try {
    const auth = socket.handshake.auth as { token?: string };
    const authHeader = socket.handshake.headers?.authorization;

    let token: string | undefined;

    if (auth && auth.token) {
      token = auth.token;
    } else if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }

    const user = await userRepository.findById(decoded.userId);
    if (!user) {
      return next(new Error('Authenticated user account not found'));
    }

    socket.user = {
      id: user.id,
      name: user.name,
      email: user.email,
    };

    next();
  } catch (error) {
    next(new Error('Socket authentication failed'));
  }
};
