import { ticketRepository } from "../repositories/ticket.repository";
import { userRepository } from "../repositories/user.repository";
import { messageRepository } from "../repositories/message.repository";
import { AuthenticatedUser, MessageType, SenderType, TicketStatus, UserRole } from "../types";
import { BadRequestError, ForbiddenError, NotFoundError } from "../utils/errors";

export class AssignmentService {
  public async assignTicket(user: AuthenticatedUser, ticketId: string, agentId: string) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenError("Only support agents or admins can assign tickets");
    }

    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    const targetAgent = await userRepository.findById(agentId);
    if (!targetAgent) {
      throw new NotFoundError("Target agent user not found");
    }

    if (targetAgent.role !== UserRole.AGENT && targetAgent.role !== UserRole.ADMIN) {
      throw new BadRequestError("Cannot assign a support ticket to a non-agent user");
    }

    if (targetAgent.status !== "ACTIVE") {
      throw new BadRequestError("Cannot assign ticket to an inactive or suspended agent");
    }

    // Update ticket assignedAgentId
    const nextStatus = ticket.status === TicketStatus.OPEN ? TicketStatus.IN_PROGRESS : ticket.status;
    const updatedTicket = await ticketRepository.updateTicket(ticketId, {
      assignedAgentId: agentId,
      status: nextStatus,
    });

    // Starting work through an assignment moves the ticket just as a status
    // request does, so it leaves the same history entry instead of a status
    // that changed with nothing to explain it.
    if (nextStatus !== ticket.status) {
      await ticketRepository.recordStatusHistory({
        ticketId,
        previousStatus: ticket.status as TicketStatus,
        newStatus: nextStatus as TicketStatus,
        changedById: user.id,
        reason: `Assigned to ${targetAgent.name}`,
      });
    }

    // Record Assignment History
    await ticketRepository.recordAssignment({
      ticketId,
      agentId,
      assignedById: user.id,
    });

    // System Message Notification
    await messageRepository.createMessage({
      ticketId,
      senderId: user.id,
      senderType: SenderType.SYSTEM,
      content: `Ticket assigned to agent ${targetAgent.name} (${targetAgent.email}) by ${user.name}`,
      messageType: MessageType.SYSTEM_EVENT,
    });

    return updatedTicket;
  }

  public async unassignTicket(user: AuthenticatedUser, ticketId: string) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenError("Only support agents or admins can unassign tickets");
    }

    const ticket = await ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new NotFoundError("Support ticket not found");
    }

    if (!ticket.assignedAgentId) {
      return ticket;
    }

    const updatedTicket = await ticketRepository.updateTicket(ticketId, {
      assignedAgentId: null,
    });

    await messageRepository.createMessage({
      ticketId,
      senderId: user.id,
      senderType: SenderType.SYSTEM,
      content: `Ticket unassigned by ${user.name}`,
      messageType: MessageType.SYSTEM_EVENT,
    });

    return updatedTicket;
  }

  public async listAgents() {
    return userRepository.findAll({
      role: UserRole.AGENT,
      limit: 100,
    });
  }
}

export const assignmentService = new AssignmentService();
