import { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { socketAuthMiddleware, AuthenticatedSocket } from './socketAuth';
import { SOCKET_EVENTS } from './events';

export class SocketManager {
  private io: SocketIOServer | null = null;
  private onlineUsers = new Set<string>();

  public init(httpServer: HttpServer): SocketIOServer {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: [env.CLIENT_URL, env.CLIENT_URL.replace('//localhost', '//127.0.0.1')],
        credentials: true,
      },
    });

    this.io.use(socketAuthMiddleware);

    this.io.on(SOCKET_EVENTS.CONNECT, (socket: AuthenticatedSocket) => {
      const userId = socket.user?.id;
      if (!userId) return;

      logger.info(`🔌 Socket connected: User ${userId} (${socket.id})`);

      // Join user-specific room
      socket.join(`user:${userId}`);
      this.onlineUsers.add(userId);

      // Broadcast userOnline event
      socket.broadcast.emit(SOCKET_EVENTS.USER_ONLINE, { userId });

      socket.on(SOCKET_EVENTS.DISCONNECT, () => {
        logger.info(`🔌 Socket disconnected: User ${userId} (${socket.id})`);
        this.onlineUsers.delete(userId);
        socket.broadcast.emit(SOCKET_EVENTS.USER_OFFLINE, { userId });
      });
    });

    return this.io;
  }

  public getIO(): SocketIOServer {
    if (!this.io) {
      throw new Error('Socket.IO is not initialized!');
    }
    return this.io;
  }

  public sendNotificationToUser(userId: string, notification: any) {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(SOCKET_EVENTS.NOTIFICATION, notification);
    }
  }

  public isUserOnline(userId: string): boolean {
    return this.onlineUsers.has(userId);
  }
}

export const socketManager = new SocketManager();
