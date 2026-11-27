import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../constants/api';
import { Message } from '../types';

const SOCKET_SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, '');

let socket: Socket | null = null;

export const connectSocket = (token: string): Socket => {
  if (socket && socket.connected) {
    return socket;
  }

  // If socket exists but disconnected, disconnect clean first
  if (socket) {
    socket.disconnect();
  }

  socket = io(SOCKET_SERVER_URL, {
    auth: {
      token,
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    autoConnect: true,
  });

  socket.on('connect', () => {
    console.log('[SocketClient] Connected to server with ID:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[SocketClient] Disconnected from server:', reason);
  });

  socket.on('connect_error', (error) => {
    console.warn('[SocketClient] Connection error:', error.message);
  });

  return socket;
};

export const getSocket = (): Socket | null => {
  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('[SocketClient] Socket disconnected and cleared');
  }
};

export const joinSocketRoom = (
  conversationId: string,
  callback?: (response: { success: boolean; error?: string }) => void
): void => {
  if (socket && socket.connected) {
    socket.emit('joinConversation', { conversationId }, callback);
  }
};

export const leaveSocketRoom = (
  conversationId: string,
  callback?: (response: { success: boolean; error?: string }) => void
): void => {
  if (socket && socket.connected) {
    socket.emit('leaveConversation', { conversationId }, callback);
  }
};

export const sendSocketMessage = (
  conversationId: string,
  content: string,
  callback?: (response: { success: boolean; data?: Message; error?: string }) => void
): void => {
  if (socket && socket.connected) {
    socket.emit('sendMessage', { conversationId, content }, callback);
  }
};

export const sendSocketTyping = (conversationId: string): void => {
  if (socket && socket.connected) {
    socket.emit('typing', { conversationId });
  }
};

export const sendSocketStopTyping = (conversationId: string): void => {
  if (socket && socket.connected) {
    socket.emit('stopTyping', { conversationId });
  }
};

export const markSocketMessageRead = (
  conversationId: string,
  messageId: string,
  callback?: (response: { success: boolean; data?: Message; error?: string }) => void
): void => {
  if (socket && socket.connected) {
    socket.emit('messageRead', { conversationId, messageId }, callback);
  }
};
