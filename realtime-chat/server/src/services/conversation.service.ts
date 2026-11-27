import { conversationRepository } from '../repositories/conversation.repository';
import { userRepository } from '../repositories/user.repository';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

export const conversationService = {
  createOneToOneConversation: async (currentUserId: string, recipientUserId: string) => {
    if (currentUserId === recipientUserId) {
      throw new BadRequestError('Cannot start a conversation with yourself');
    }

    const recipient = await userRepository.findById(recipientUserId);
    if (!recipient) {
      throw new NotFoundError('Recipient user not found');
    }

    // Check if 1-to-1 conversation already exists
    const existingConversation = await conversationRepository.findExistingOneToOne(
      currentUserId,
      recipientUserId
    );

    if (existingConversation) {
      return existingConversation;
    }

    // Create new conversation
    return conversationRepository.createOneToOne(currentUserId, recipientUserId);
  },

  getUserConversations: async (userId: string) => {
    return conversationRepository.getUserConversations(userId);
  },

  getConversationById: async (conversationId: string, currentUserId: string) => {
    const isMember = await conversationRepository.isMember(conversationId, currentUserId);
    if (!isMember) {
      throw new ForbiddenError('You do not have access to this conversation');
    }

    const conversation = await conversationRepository.findConversationById(conversationId);
    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    return conversation;
  },

  verifyMembership: async (conversationId: string, userId: string) => {
    const isMember = await conversationRepository.isMember(conversationId, userId);
    if (!isMember) {
      throw new ForbiddenError('You do not have access to this conversation');
    }
  },
};
