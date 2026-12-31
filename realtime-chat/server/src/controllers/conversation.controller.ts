import { Response, NextFunction } from 'express';
import { conversationService } from '../services/conversation.service';
import { AuthenticatedRequest } from '../types';
import { sendSuccess } from '../utils/response';
import { getIOIfReady } from '../realtime/socket';
import { joinMemberSocketsToRoom } from '../realtime/socketRooms';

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
      // The sockets of both members are already connected when a thread is
      // opened from the app, so they have to be moved into its room now.
      const io = getIOIfReady();
      if (io) {
        joinMemberSocketsToRoom(
          io,
          conversation.id,
          conversation.members.map((member) => member.userId)
        );
      }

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
