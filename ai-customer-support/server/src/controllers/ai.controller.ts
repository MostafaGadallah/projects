import { Response, NextFunction } from "express";
import { RequestWithUser } from "../types";
import { aiService } from "../ai/ai.service";
import { aiChatSchema } from "../validators/ai.validator";

export class AIController {
  public chat = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const input = aiChatSchema.parse(req.body);
      const user = req.user!;

      const response = await aiService.processCustomerMessage({
        userId: user.id,
        userName: user.name,
        message: input.message,
        conversationId: input.conversationId,
        ticketId: input.ticketId,
      });

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const aiController = new AIController();
