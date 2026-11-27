import { Response, NextFunction } from 'express';
import { messageService } from '../services/message.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';

export const messageController = {
  createMessage: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const senderId = req.user!.id;
      const conversationId = Array.isArray(req.params.conversationId)
        ? req.params.conversationId[0]!
        : req.params.conversationId!;
      const { content } = req.body;

      const message = await messageService.createMessage(conversationId, senderId, content);
      sendSuccess(res, message, 'Message created', 201);
    } catch (error) {
      next(error);
    }
  },

  getMessages: async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.user!.id;
      const conversationId = Array.isArray(req.params.conversationId)
        ? req.params.conversationId[0]!
        : req.params.conversationId!;
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 30;

      const result = await messageService.getMessages(conversationId, userId, page, limit);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },
};
