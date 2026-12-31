import { ticketRepository, TicketFilterOptions } from "../repositories/ticket.repository";
import { categoryRepository } from "../repositories/category.repository";
import { generateTicketNumber } from "../utils/ticketNumber";
import { CreateTicketInput, UpdateTicketInput, UpdateTicketStatusInput, EscalateTicketInput } from "../validators/ticket.validator";
import { AuthenticatedUser, TicketPriority, TicketStatus, UserRole, SenderType, MessageType } from "../types";
import { NotFoundError, ForbiddenError, BadRequestError, ServiceUnavailableError } from "../utils/errors";
import { messageRepository } from "../repositories/message.repository";
import { aiService } from "../ai/ai.service";

// A concurrent create can take the number between the read and the insert; the
// unique index then rejects the row with P2002 and the caller retries. Five was
// not enough for a burst: six tickets submitted at the same moment collide with
// each other, not just with the row that was there, and the last one ran out of
// attempts and answered 500.
const TICKET_NUMBER_ATTEMPTS = 12;

function isTicketNumberTaken(err: unknown): boolean {
  const prismaError = err as { code?: string; meta?: { target?: string[] | string } };
  if (prismaError?.code !== "P2002") return false;
  const target = prismaError.meta?.target;
  const fields = Array.isArray(target) ? target.join(",") : String(target ?? "");
  return fields.includes("ticketNumber");
}

// Valid status transitions map
const VALID_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.OPEN]: [
    TicketStatus.IN_PROGRESS,
    TicketStatus.WAITING_FOR_CUSTOMER,
    TicketStatus.ESCALATED,
    TicketStatus.RESOLVED,
    TicketStatus.CLOSED,
  ],
  [TicketStatus.IN_PROGRESS]: [
    TicketStatus.WAITING_FOR_CUSTOMER,
    TicketStatus.ESCALATED,
    TicketStatus.RESOLVED,
    TicketStatus.CLOSED,
  ],
  [TicketStatus.WAITING_FOR_CUSTOMER]: [
    TicketStatus.IN_PROGRESS,
    TicketStatus.ESCALATED,
    TicketStatus.RESOLVED,
    TicketStatus.CLOSED,
  ],
  [TicketStatus.ESCALATED]: [
    TicketStatus.IN_PROGRESS,
    TicketStatus.WAITING_FOR_CUSTOMER,
    TicketStatus.RESOLVED,
    TicketStatus.CLOSED,
  ],
  [TicketStatus.RESOLVED]: [
    TicketStatus.CLOSED,
    TicketStatus.OPEN, // Re-open
  ],
  [TicketStatus.CLOSED]: [
    // CLOSED tickets are immutable unless explicitly reopened by Admin/Agent
    TicketStatus.OPEN,
  ],
};

/**
 * Escalation raises priority; it never lowers a ticket somebody already marked
 * urgent. Used by the explicit escalation route and by the AI's automatic one.
 */
export function escalatedPriority(currentPriority: string): TicketPriority {
  return currentPriority === TicketPriority.URGENT ? TicketPriority.URGENT : TicketPriority.HIGH;
}

export class TicketService {
  public async createTicket(user: AuthenticatedUser, input: CreateTicketInput) {
    const category = await categoryRepository.findById(input.categoryId);
    if (!category || !category.active) {
      throw new BadRequestError("Invalid or inactive category selected");
    }

    // Two customers submitting at the same moment used to read the same last
    // number and one of them got a 500 on the unique ticket number. The insert
    // now retries with a freshly read number instead.
    let ticket: Awaited<ReturnType<typeof ticketRepository.createTicket>> | undefined;
    for (let attempt = 1; attempt <= TICKET_NUMBER_ATTEMPTS; attempt += 1) {
      const ticketNumber = await generateTicketNumber();
      try {
        ticket = await ticketRepository.createTicket({
          ticketNumber,
          customerId: user.id,
          subject: input.subject,
          description: input.description,
          categoryId: input.categoryId,
          priority: input.priority || TicketPriority.MEDIUM,
          status: TicketStatus.OPEN,
        });
        break;
      } catch (err) {
        if (!isTicketNumberTaken(err)) {
          throw err;
        }
        if (attempt === TICKET_NUMBER_ATTEMPTS) {
          // Every attempt lost the race. That is a busy server, not a bad
          // request, and the caller gets a clean answer instead of the ORM's.
          throw new ServiceUnavailableError(
            "Could not allocate a ticket number just now. Please submit the ticket again."
          );
        }
        // Retrying in lockstep let the same two contenders collide again on the
        // next attempt; a short, growing pause spreads them out.
        await new Promise((resolve) => setTimeout(resolve, Math.random() * 10 * attempt));
      }
    }

    if (!ticket) {
      throw new Error("Could not allocate a ticket number");
    }

    // Record initial message
    await messageRepository.createMessage({
      ticketId: ticket.id,
      senderId: user.id,
      senderType: SenderType.CUSTOMER,
      content: input.description,
      messageType: MessageType.TEXT,
    });

    // Record status history
    await ticketRepository.recordStatusHistory({
      ticketId: ticket.id,
      previousStatus: TicketStatus.OPEN,
      newStatus: TicketStatus.OPEN,
      changedById: user.id,
      reason: "Ticket created",
    });

    // Automatically trigger AI assistance foundation for initial response if helpful
    try {
      const aiResponse = await aiService.processCustomerMessage({
        userId: user.id,
        userName: user.name,
        message: `${input.subject}\n\n${input.description}`,
        ticketId: ticket.id,
        categoryId: input.categoryId,
      });

      if (aiResponse && aiResponse.response) {
        await messageRepository.createMessage({
          ticketId: ticket.id,
          senderType: SenderType.AI,
          content: aiResponse.response,
          messageType: MessageType.AI_RESPONSE,
        });

        if (aiResponse.shouldEscalate) {
          await this.escalateTicket(user, ticket.id, {
            reason: aiResponse.escalationReason || "Automated AI confidence check triggered escalation.",
          });
        }
      }
    } catch (aiErr) {
      // Non-blocking AI error handling
    }

    return this.getTicketById(user, ticket.id);
  }

  public async getTicketById(user: AuthenticatedUser, ticketId: string) {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Role-based access control check
    if (user.role === UserRole.CUSTOMER && ticket.customerId !== user.id) {
      throw new ForbiddenError("You do not have permission to view this ticket");
    }

    return ticket;
  }

  public async getTickets(user: AuthenticatedUser, options: TicketFilterOptions) {
    const filters: TicketFilterOptions = { ...options };

    // Enforce Customer Isolation
    if (user.role === UserRole.CUSTOMER) {
      filters.customerId = user.id;
    } else if (user.role === UserRole.AGENT && options.assignedAgentId === "me") {
      filters.assignedAgentId = user.id;
    }

    return ticketRepository.findAll(filters);
  }

  public async updateTicketStatus(
    user: AuthenticatedUser,
    ticketId: string,
    input: UpdateTicketStatusInput
  ) {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Access control: Customers can only resolve/close their own tickets
    if (user.role === UserRole.CUSTOMER) {
      if (ticket.customerId !== user.id) {
        throw new ForbiddenError("You do not have permission to modify this ticket");
      }
      if (input.status !== TicketStatus.RESOLVED && input.status !== TicketStatus.CLOSED) {
        throw new ForbiddenError("Customers can only resolve or close their own tickets");
      }
    }

    const currentStatus = ticket.status as TicketStatus;
    const newStatus = input.status;

    if (currentStatus === newStatus) {
      return ticket;
    }

    // Validate Status Transitions
    const allowed = VALID_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new BadRequestError(`Invalid status transition from ${currentStatus} to ${newStatus}`);
    }

    const updateData: any = {
      status: newStatus,
    };

    // A ticket that goes back to work is not resolved and not closed any more,
    // so the moment it happened has to go with the status it belonged to.
    if (newStatus === TicketStatus.RESOLVED) {
      updateData.resolvedAt = new Date();
      updateData.closedAt = null;
    } else if (newStatus === TicketStatus.CLOSED) {
      updateData.closedAt = new Date();
    } else if (newStatus === TicketStatus.OPEN) {
      updateData.resolvedAt = null;
      updateData.closedAt = null;
    }

    const updated = await ticketRepository.updateTicket(ticketId, updateData);

    // Record Status History
    await ticketRepository.recordStatusHistory({
      ticketId,
      previousStatus: currentStatus,
      newStatus,
      changedById: user.id,
      reason: input.reason || `Status updated to ${newStatus}`,
    });

    // Record System Message
    await messageRepository.createMessage({
      ticketId,
      senderId: user.id,
      senderType: SenderType.SYSTEM,
      content: `Ticket status changed from ${currentStatus} to ${newStatus}${input.reason ? `: ${input.reason}` : ""}`,
      messageType: MessageType.SYSTEM_EVENT,
    });

    return updated;
  }

  public async escalateTicket(user: AuthenticatedUser, ticketId: string, input: EscalateTicketInput) {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    const previousStatus = ticket.status as TicketStatus;

    // Escalation went around the transition map, so a closed or resolved ticket
    // could be escalated back into work.
    const allowed = VALID_TRANSITIONS[previousStatus] || [];
    if (!allowed.includes(TicketStatus.ESCALATED)) {
      throw new BadRequestError(
        `Invalid status transition from ${previousStatus} to ${TicketStatus.ESCALATED}`
      );
    }

    const updated = await ticketRepository.updateTicket(ticketId, {
      status: TicketStatus.ESCALATED,
      priority: escalatedPriority(ticket.priority),
    });

    await ticketRepository.recordStatusHistory({
      ticketId,
      previousStatus,
      newStatus: TicketStatus.ESCALATED,
      changedById: user.id,
      reason: input.reason,
    });

    await messageRepository.createMessage({
      ticketId,
      senderId: user.id,
      senderType: SenderType.SYSTEM,
      content: `Ticket escalated to senior support: ${input.reason}`,
      messageType: MessageType.SYSTEM_EVENT,
    });

    return updated;
  }

  public async updateTicket(user: AuthenticatedUser, ticketId: string, input: UpdateTicketInput) {
    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    if (user.role === UserRole.CUSTOMER && ticket.customerId !== user.id) {
      throw new ForbiddenError("You do not have permission to modify this ticket");
    }

    // Customers cannot modify assignment or status arbitrarily
    if (user.role === UserRole.CUSTOMER) {
      delete input.assignedAgentId;
      delete input.status;
    }

    return ticketRepository.updateTicket(ticketId, input);
  }
}

export const ticketService = new TicketService();
