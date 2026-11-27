import { conversationService } from '../services/conversation.service';
import { AuthenticatedSocket } from './types';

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
