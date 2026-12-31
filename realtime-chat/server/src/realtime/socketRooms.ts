import { Server } from 'socket.io';
import { conversationService } from '../services/conversation.service';
import { presenceTracker } from './presence';
import {
  AuthenticatedSocket,
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from './types';

export const getConversationRoom = (conversationId: string): string => {
  return `conversation:${conversationId}`;
};

export const joinConversationRoom = async (
  socket: AuthenticatedSocket,
  conversationId: string
): Promise<void> => {
  if (!socket.user) {
    throw new Error('Unauthenticated socket');
  }

  // Validate user is a member of the conversation before joining
  await conversationService.verifyMembership(conversationId, socket.user.id);

  const room = getConversationRoom(conversationId);
  socket.join(room);
};

export const leaveConversationRoom = (
  socket: AuthenticatedSocket,
  conversationId: string
): void => {
  const room = getConversationRoom(conversationId);
  socket.leave(room);
};

/**
 * A conversation opened after both people are already connected has no room
 * members yet: each socket joined only the rooms that existed when it
 * connected, so messages to the new thread reached nobody until a reconnect.
 * Put every member's live sockets in the room as soon as the thread exists.
 */
export const joinMemberSocketsToRoom = (
  io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  conversationId: string,
  memberUserIds: string[]
): void => {
  const socketIds = memberUserIds.flatMap((userId) => presenceTracker.getUserSocketIds(userId));
  if (socketIds.length === 0) return;

  io.in(socketIds).socketsJoin(getConversationRoom(conversationId));
};
