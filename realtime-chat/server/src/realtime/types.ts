import { Socket } from 'socket.io';

export interface SocketUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthenticatedSocket extends Socket {
  user?: SocketUser;
}

export interface ClientToServerEvents {
  joinConversation: (
    payload: { conversationId: string },
    callback?: (response: { success: boolean; error?: string }) => void
  ) => void;
  leaveConversation: (
    payload: { conversationId: string },
    callback?: (response: { success: boolean; error?: string }) => void
  ) => void;
  sendMessage: (
    payload: { conversationId: string; content: string },
    callback?: (response: { success: boolean; data?: any; error?: string }) => void
  ) => void;
  typing: (payload: { conversationId: string }) => void;
  stopTyping: (payload: { conversationId: string }) => void;
  messageRead: (
    payload: { conversationId: string; messageId: string },
    callback?: (response: { success: boolean; data?: any; error?: string }) => void
  ) => void;
}

export interface ServerToClientEvents {
  receiveMessage: (message: any) => void;
  typing: (payload: { conversationId: string; userId: string; userName: string }) => void;
  stopTyping: (payload: { conversationId: string; userId: string }) => void;
  messageRead: (payload: { conversationId: string; messageId: string; readAt: string }) => void;
  userOnline: (payload: { userId: string }) => void;
  userOffline: (payload: { userId: string }) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  user?: SocketUser;
}
