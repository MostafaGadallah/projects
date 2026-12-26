import { conversationRepository } from '../repositories/conversation.repository';
import { userRepository } from '../repositories/user.repository';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { runInQueue } from '../utils/keyedQueue';

export const conversationService = {
  /**
   * Opening a chat is check-then-create, so two people tapping "message" on
   * each other at the same moment each found nothing and created a thread: the
   * pair ended up with two conversations and their messages split across them.
   * The pair runs one at a time, and the second caller finds the first thread.
   */
  createOneToOneConversation: async (currentUserId: string, recipientUserId: string) => {
    if (currentUserId === recipientUserId) {
      throw new BadRequestError('Cannot start a conversation with yourself');
    }

    const recipient = await userRepository.findById(recipientUserId);
    if (!recipient) {
      throw new NotFoundError('Recipient user not found');
    }

    const pairKey = [currentUserId, recipientUserId].sort().join(':');

    return runInQueue(pairKey, async () => {
      const existingConversation = await conversationRepository.findExistingOneToOne(
        currentUserId,
        recipientUserId
      );

      if (existingConversation) {
        return existingConversation;
      }

      return conversationRepository.createOneToOne(currentUserId, recipientUserId);
    });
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
