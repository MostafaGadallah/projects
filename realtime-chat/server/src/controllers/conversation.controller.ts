import { Response, NextFunction } from 'express';
import { conversationService } from '../services/conversation.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';

export const conversationController = {
  createConversation: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const currentUserId = req.user!.id;
      const { recipientUserId } = req.body;
      const conversation = await conversationService.createOneToOneConversation(
        currentUserId,
        recipientUserId
      );
      sendSuccess(res, conversation, 'Conversation retrieved or created', 201);
    } catch (error) {
      next(error);
    }
  },

  getConversations: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const currentUserId = req.user!.id;
      const conversations = await conversationService.getUserConversations(currentUserId);
      sendSuccess(res, conversations);
    } catch (error) {
      next(error);
    }
  },

  getConversationById: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const currentUserId = req.user!.id;
      const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
      const conversation = await conversationService.getConversationById(id, currentUserId);
      sendSuccess(res, conversation);
    } catch (error) {
      next(error);
    }
  },
};
