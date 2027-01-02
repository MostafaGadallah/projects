import { messageRepository } from '../repositories/message.repository';
import { conversationService } from './conversation.service';
import { BadRequestError, NotFoundError } from '../utils/errors';

export const messageService = {
  createMessage: async (
    conversationId: string,
    senderId: string,
    content: string
  ) => {
    const trimmedContent = content.trim();
    if (!trimmedContent) {
      throw new BadRequestError('Message content cannot be empty');
    }

    // Verify user is member of conversation before creating message
    await conversationService.verifyMembership(conversationId, senderId);

    return messageRepository.createMessage({
      conversationId,
      senderId,
      content: trimmedContent,
    });
  },

  getMessages: async (
    conversationId: string,
    userId: string,
    page: number = 1,
    limit: number = 30
  ) => {
    // Verify user is member of conversation before returning messages
    await conversationService.verifyMembership(conversationId, userId);

    return messageRepository.getMessagesByConversation(conversationId, page, limit);
  },

  markMessageAsRead: async (conversationId: string, messageId: string, userId: string) => {
    // Verify user is member of conversation
    await conversationService.verifyMembership(conversationId, userId);

    const message = await messageRepository.findMessageById(messageId);
    if (!message || message.conversationId !== conversationId) {
      throw new NotFoundError('Message not found in this conversation');
    }

    // A read receipt says the other side has seen it. The sender writing one
    // for their own message told them a message nobody had opened was read.
    if (message.senderId === userId) {
      throw new BadRequestError('A message cannot be marked as read by its own sender');
    }

    // If message is already read, return it as is
    if (message.readAt) {
      return message;
    }

    return messageRepository.markAsRead(messageId);
  },
};
