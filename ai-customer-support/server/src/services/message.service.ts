import { messageRepository } from "../repositories/message.repository";
import { ticketRepository } from "../repositories/ticket.repository";
import { AuthenticatedUser, MessageType, SenderType, TicketStatus, UserRole } from "../types";
import { ForbiddenError, NotFoundError, BadRequestError } from "../utils/errors";
import { CreateMessageInput, CreateInternalNoteInput } from "../validators/message.validator";
import { aiService } from "../ai/ai.service";
import { escalatedPriority } from "./ticket.service";

export class MessageService {
  public async getMessages(user: AuthenticatedUser, ticketId: string) {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    if (user.role === UserRole.CUSTOMER && ticket.customerId !== user.id) {
      throw new ForbiddenError("You do not have permission to view messages for this ticket");
    }

    // MANDATORY PRIVACY SECURITY: Customers MUST NEVER see internal notes
    const includeInternal = user.role === UserRole.AGENT || user.role === UserRole.ADMIN;

    return messageRepository.findMessagesByTicket(ticketId, includeInternal);
  }

  public async addMessage(user: AuthenticatedUser, ticketId: string, input: CreateMessageInput) {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    if (user.role === UserRole.CUSTOMER && ticket.customerId !== user.id) {
      throw new ForbiddenError("You do not have permission to reply to this ticket");
    }

    if (ticket.status === TicketStatus.CLOSED) {
      throw new BadRequestError("Cannot reply to a closed ticket. Please open a new ticket or request to re-open.");
    }

    const senderType =
      user.role === UserRole.CUSTOMER
        ? SenderType.CUSTOMER
        : user.role === UserRole.AGENT || user.role === UserRole.ADMIN
        ? SenderType.AGENT
        : SenderType.SYSTEM;

    const message = await messageRepository.createMessage({
      ticketId,
      senderId: user.id,
      senderType,
      content: input.content,
      messageType: MessageType.TEXT,
      isInternal: false,
    });

    // If customer replies while WAITING_FOR_CUSTOMER, auto update status to IN_PROGRESS
    if (user.role === UserRole.CUSTOMER && ticket.status === TicketStatus.WAITING_FOR_CUSTOMER) {
      await ticketRepository.updateTicket(ticketId, { status: TicketStatus.IN_PROGRESS });
      await ticketRepository.recordStatusHistory({
        ticketId,
        previousStatus: TicketStatus.WAITING_FOR_CUSTOMER,
        newStatus: TicketStatus.IN_PROGRESS,
        changedById: user.id,
        reason: "Customer replied to ticket",
      });
    }

    // Trigger AI assistance for customer replies if requested/unassigned
    if (user.role === UserRole.CUSTOMER && !ticket.assignedAgentId) {
      try {
        const aiResponse = await aiService.processCustomerMessage({
          userId: user.id,
          userName: user.name,
          message: input.content,
          ticketId,
          categoryId: ticket.categoryId,
        });

        if (aiResponse && aiResponse.response) {
          await messageRepository.createMessage({
            ticketId,
            senderType: SenderType.AI,
            content: aiResponse.response,
            messageType: MessageType.AI_RESPONSE,
            isInternal: false,
          });

          if (aiResponse.shouldEscalate && ticket.status !== TicketStatus.ESCALATED) {
            await ticketRepository.updateTicket(ticketId, {
              status: TicketStatus.ESCALATED,
              priority: escalatedPriority(ticket.priority),
            });
            await ticketRepository.recordStatusHistory({
              ticketId,
              previousStatus: ticket.status as TicketStatus,
              newStatus: TicketStatus.ESCALATED,
              changedById: undefined,
              reason: aiResponse.escalationReason || "AI triggered escalation",
            });
          }
        }
      } catch (aiErr) {
        // AI failure will not block user message delivery
      }
    }

    return message;
  }

  public async addInternalNote(user: AuthenticatedUser, ticketId: string, input: CreateInternalNoteInput) {
    if (user.role !== UserRole.AGENT && user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only support agents and admins can add internal notes");
    }

    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    return messageRepository.createMessage({
      ticketId,
      senderId: user.id,
      senderType: SenderType.AGENT,
      content: input.content,
      messageType: MessageType.INTERNAL_NOTE,
      isInternal: true, // Stored as internal note
    });
  }
}

export const messageService = new MessageService();
