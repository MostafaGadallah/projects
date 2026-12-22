import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { conversationService } from '../services/conversation.service';
import { presenceTracker } from './presence';
import { socketAuthMiddleware } from './socketAuth';
import { registerSocketEventHandlers } from './socketEvents';
import { getConversationRoom } from './socketRooms';
import { AuthenticatedSocket, ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData } from './types';

let io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> | null = null;

export const initRealtime = (
  httpServer: HttpServer
): Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> => {
  io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN,
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Apply JWT Socket Authentication Middleware
  io.use(socketAuthMiddleware);

  io.on('connection', async (socket: AuthenticatedSocket) => {
    const user = socket.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    console.log(`[Socket] User connected: ${user.name} (${user.id}) | Socket ID: ${socket.id}`);

    // Track multi-socket presence
    const justCameOnline = presenceTracker.addSocket(user.id, socket.id);
    if (justCameOnline) {
      io?.emit('userOnline', { userId: user.id });
    }

    // Register the handlers before anything is awaited, so an event a client
    // sends the moment it connects is answered instead of dropped.
    registerSocketEventHandlers(io!, socket);

    // Automatically join user's active conversation rooms on connection
    try {
      const userConversations = await conversationService.getUserConversations(user.id);
      userConversations.forEach((conv) => {
        socket.join(getConversationRoom(conv.id));
      });
    } catch (error) {
      console.error(`[Socket] Error joining default rooms for ${user.id}:`, error);
    }

    // Disconnect handler
    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User disconnected: ${user.name} (${user.id}) | Reason: ${reason}`);
      const wentOffline = presenceTracker.removeSocket(user.id, socket.id);
      if (wentOffline) {
        io?.emit('userOffline', { userId: user.id });
      }
    });
  });

  return io;
};

export const getIO = (): Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> => {
  if (!io) {
    throw new Error('Socket.IO has not been initialized');
  }
  return io;
};

/**
 * The server, or null when realtime has not been started (for example in a test
 * that only drives the HTTP surface). Callers that want to broadcast from an
 * HTTP route use this so a message posted over HTTP still reaches the room, and
 * a process without sockets still answers.
 */
export const getIOIfReady = (): Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
> | null => io;
