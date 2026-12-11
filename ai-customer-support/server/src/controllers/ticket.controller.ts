import { Response, NextFunction } from "express";
import { RequestWithUser, TicketPriority, TicketStatus } from "../types";
import { ticketService } from "../services/ticket.service";
import { assignmentService } from "../services/assignment.service";
import {
  createTicketSchema,
  updateTicketSchema,
  updateTicketStatusSchema,
  assignTicketSchema,
  escalateTicketSchema,
  ticketListQuerySchema,
} from "../validators/ticket.validator";

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
}

export class TicketController {
  public createTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const input = createTicketSchema.parse(req.body);
      const ticket = await ticketService.createTicket(req.user!, input);
      res.status(201).json({
        success: true,
        message: "Ticket created successfully",
        data: ticket,
      });
    } catch (error) {
      next(error);
    }
  };

  public getTickets = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const query = ticketListQuerySchema.parse(req.query);

      const result = await ticketService.getTickets(req.user!, query);

      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  public getTicketById = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const ticket = await ticketService.getTicketById(req.user!, ticketId);
      res.status(200).json({
        success: true,
        data: ticket,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const input = updateTicketSchema.parse(req.body);
      const updated = await ticketService.updateTicket(req.user!, ticketId, input);
      res.status(200).json({
        success: true,
        message: "Ticket updated successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateTicketStatus = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const input = updateTicketStatusSchema.parse(req.body);
      const updated = await ticketService.updateTicketStatus(req.user!, ticketId, input);
      res.status(200).json({
        success: true,
        message: `Ticket status updated to ${input.status}`,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public assignTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const input = assignTicketSchema.parse(req.body);
      const updated = await assignmentService.assignTicket(req.user!, ticketId, input.agentId);
      res.status(200).json({
        success: true,
        message: "Ticket assigned successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public unassignTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const updated = await assignmentService.unassignTicket(req.user!, ticketId);
      res.status(200).json({
        success: true,
        message: "Ticket unassigned successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public escalateTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const input = escalateTicketSchema.parse(req.body);
      const updated = await ticketService.escalateTicket(req.user!, ticketId, input);
      res.status(200).json({
        success: true,
        message: "Ticket escalated to support leads",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public resolveTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const updated = await ticketService.updateTicketStatus(req.user!, ticketId, {
        status: TicketStatus.RESOLVED,
        // Express 5 leaves req.body undefined when the request has no body.
        reason: req.body?.reason || "Ticket marked as resolved",
      });
      res.status(200).json({
        success: true,
        message: "Ticket resolved successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public closeTicket = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const ticketId = getParam(req.params.id);
      const updated = await ticketService.updateTicketStatus(req.user!, ticketId, {
        status: TicketStatus.CLOSED,
        reason: req.body?.reason || "Ticket closed",
      });
      res.status(200).json({
        success: true,
        message: "Ticket closed successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const ticketController = new TicketController();
