import { Response, NextFunction } from 'express';
import { messageService } from '../services/message.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';
import { messagePaginationSchema } from '../validators/message.validator';
import { getIOIfReady } from '../realtime/socket';
import { getConversationRoom } from '../realtime/socketRooms';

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

      // A message posted over HTTP used to be stored and never broadcast, so
      // everyone already in the conversation saw it only on their next refresh.
      const io = getIOIfReady();
      if (io) {
        io.to(getConversationRoom(conversationId)).emit('receiveMessage', message);
      }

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
      const { page, limit } = messagePaginationSchema.parse(req.query);

      const result = await messageService.getMessages(conversationId, userId, page, limit);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  },
};
