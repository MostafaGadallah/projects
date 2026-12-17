import { Response, NextFunction } from "express";
import { RequestWithUser } from "../types";
import { messageService } from "../services/message.service";
import { createMessageSchema, createInternalNoteSchema } from "../validators/message.validator";
import { publishInternalNote, publishTicketMessage } from "../realtime/support";

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
}

export class MessageController {
  public getMessages = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const messages = await messageService.getMessages(req.user!, ticketId);
      res.status(200).json({
        success: true,
        data: messages,
      });
    } catch (error) {
      next(error);
    }
  };

  public addMessage = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const input = createMessageSchema.parse(req.body);
      const message = await messageService.addMessage(req.user!, ticketId, input);
      publishTicketMessage(ticketId, message);
      res.status(201).json({
        success: true,
        message: "Message sent successfully",
        data: message,
      });
    } catch (error) {
      next(error);
    }
  };

  public addInternalNote = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const input = createInternalNoteSchema.parse(req.body);
      const note = await messageService.addInternalNote(req.user!, ticketId, input);
      publishInternalNote(ticketId, note);
      res.status(201).json({
        success: true,
        message: "Internal note added",
        data: note,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const messageController = new MessageController();
