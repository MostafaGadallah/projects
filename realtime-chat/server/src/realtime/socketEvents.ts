import { Server } from 'socket.io';
import { z } from 'zod';
import { messageService } from '../services/message.service';
import { conversationService } from '../services/conversation.service';
import { getConversationRoom, joinConversationRoom, leaveConversationRoom } from './socketRooms';
import { AuthenticatedSocket, ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData } from './types';

const joinLeaveSchema = z.object({
  conversationId: z.string().min(1, 'Conversation ID is required'),
});

const sendMessageSchema = z.object({
  conversationId: z.string().min(1, 'Conversation ID is required'),
  content: z.string().trim().min(1, 'Message content cannot be empty').max(2000, 'Message content is too long'),
});

const messageReadSchema = z.object({
  conversationId: z.string().min(1, 'Conversation ID is required'),
  messageId: z.string().min(1, 'Message ID is required'),
});

export const registerSocketEventHandlers = (
  io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  socket: AuthenticatedSocket
): void => {
  const userId = socket.user!.id;
  const userName = socket.user!.name;

  // 1. joinConversation
  socket.on('joinConversation', async (payload, callback) => {
    try {
      const parsed = joinLeaveSchema.parse(payload);
      await joinConversationRoom(socket, parsed.conversationId);
      if (callback) callback({ success: true });
    } catch (error: any) {
      if (callback) callback({ success: false, error: error.message || 'Failed to join conversation room' });
    }
  });

  // 2. leaveConversation
  socket.on('leaveConversation', (payload, callback) => {
    try {
      const parsed = joinLeaveSchema.parse(payload);
      leaveConversationRoom(socket, parsed.conversationId);
      if (callback) callback({ success: true });
    } catch (error: any) {
      if (callback) callback({ success: false, error: error.message || 'Failed to leave conversation room' });
    }
  });

  // 3. sendMessage
  socket.on('sendMessage', async (payload, callback) => {
    try {
      const parsed = sendMessageSchema.parse(payload);

      // Sender is strictly derived from authenticated socket
      const message = await messageService.createMessage(
        parsed.conversationId,
        userId,
        parsed.content
      );

      const room = getConversationRoom(parsed.conversationId);

      // Emit receiveMessage event to all users in the conversation room
      io.to(room).emit('receiveMessage', message);

      if (callback) callback({ success: true, data: message });
    } catch (error: any) {
      if (callback) callback({ success: false, error: error.message || 'Failed to send message' });
    }
  });

  // 4. typing
  socket.on('typing', async (payload) => {
    try {
      const parsed = joinLeaveSchema.parse(payload);
      await conversationService.verifyMembership(parsed.conversationId, userId);

      const room = getConversationRoom(parsed.conversationId);
      // Broadcast to others in the room
      socket.to(room).emit('typing', {
        conversationId: parsed.conversationId,
        userId,
        userName,
      });
    } catch {
      // Ignore unauthorized typing events
    }
  });

  // 5. stopTyping
  socket.on('stopTyping', async (payload) => {
    try {
      const parsed = joinLeaveSchema.parse(payload);
      await conversationService.verifyMembership(parsed.conversationId, userId);

      const room = getConversationRoom(parsed.conversationId);
      // Broadcast to others in the room
      socket.to(room).emit('stopTyping', {
        conversationId: parsed.conversationId,
        userId,
      });
    } catch {
      // Ignore unauthorized stopTyping events
    }
  });

  // 6. messageRead
  socket.on('messageRead', async (payload, callback) => {
    try {
      const parsed = messageReadSchema.parse(payload);
      const updatedMessage = await messageService.markMessageAsRead(
        parsed.conversationId,
        parsed.messageId,
        userId
      );

      const room = getConversationRoom(parsed.conversationId);
      io.to(room).emit('messageRead', {
        conversationId: parsed.conversationId,
        messageId: parsed.messageId,
        readAt: updatedMessage.readAt ? updatedMessage.readAt.toISOString() : new Date().toISOString(),
      });

      if (callback) callback({ success: true, data: updatedMessage });
    } catch (error: any) {
      if (callback) callback({ success: false, error: error.message || 'Failed to mark message as read' });
    }
  });
};
