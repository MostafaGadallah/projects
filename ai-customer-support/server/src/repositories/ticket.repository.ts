import { prisma } from "../config/prisma";
import { TicketPriority, TicketStatus } from "../types";

export interface TicketFilterOptions {
  page?: number;
  limit?: number;
  customerId?: string;
  assignedAgentId?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  categoryId?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export class TicketRepository {
  async createTicket(data: {
    ticketNumber: string;
    customerId: string;
    subject: string;
    description: string;
    categoryId: string;
    priority?: TicketPriority;
    status?: TicketStatus;
    source?: string;
  }) {
    return prisma.supportTicket.create({
      data: {
        ticketNumber: data.ticketNumber,
        customerId: data.customerId,
        subject: data.subject,
        description: data.description,
        categoryId: data.categoryId,
        priority: data.priority || TicketPriority.MEDIUM,
        status: data.status || TicketStatus.OPEN,
        source: data.source || "WEB",
      },
      include: {
        customer: {
          select: { id: true, name: true, email: true, role: true },
        },
        category: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.supportTicket.findUnique({
      where: { id },
      include: {
        customer: {
          select: { id: true, name: true, email: true, role: true },
        },
        assignedAgent: {
          select: { id: true, name: true, email: true, role: true },
        },
        category: true,
        statusHistory: {
          include: {
            changedBy: { select: { id: true, name: true, role: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        assignments: {
          include: {
            agent: { select: { id: true, name: true, email: true } },
            assignedBy: { select: { id: true, name: true } },
          },
          orderBy: { assignedAt: "desc" },
        },
      },
    });
  }

  async findByTicketNumber(ticketNumber: string) {
    return prisma.supportTicket.findUnique({
      where: { ticketNumber },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        category: true,
      },
    });
  }

  async findAll(options: TicketFilterOptions) {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (options.customerId) where.customerId = options.customerId;
    if (options.assignedAgentId) where.assignedAgentId = options.assignedAgentId;
    if (options.status) where.status = options.status;
    if (options.priority) where.priority = options.priority;
    if (options.categoryId) where.categoryId = options.categoryId;
    if (options.search) {
      where.OR = [
        { ticketNumber: { contains: options.search } },
        { subject: { contains: options.search } },
        { description: { contains: options.search } },
      ];
    }

    const orderBy: any = {};
    const sortField = options.sortBy || "createdAt";
    const sortDir = options.sortOrder || "desc";
    orderBy[sortField] = sortDir;

    const [total, data] = await Promise.all([
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          customer: { select: { id: true, name: true, email: true } },
          assignedAgent: { select: { id: true, name: true, email: true } },
          category: true,
        },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  async updateTicket(id: string, data: any) {
    return prisma.supportTicket.update({
      where: { id },
      data,
      include: {
        customer: { select: { id: true, name: true, email: true } },
        assignedAgent: { select: { id: true, name: true, email: true } },
        category: true,
      },
    });
  }

  async recordStatusHistory(data: {
    ticketId: string;
    previousStatus: TicketStatus;
    newStatus: TicketStatus;
    changedById?: string;
    reason?: string;
  }) {
    return prisma.ticketStatusHistory.create({
      data: {
        ticketId: data.ticketId,
        previousStatus: data.previousStatus,
        newStatus: data.newStatus,
        changedById: data.changedById,
        reason: data.reason,
      },
    });
  }

  async recordAssignment(data: {
    ticketId: string;
    agentId: string;
    assignedById?: string;
  }) {
    // Inactivate any previous active assignments
    await prisma.ticketAssignment.updateMany({
      where: { ticketId: data.ticketId, status: "ACTIVE" },
      data: { status: "INACTIVE", unassignedAt: new Date() },
    });

    return prisma.ticketAssignment.create({
      data: {
        ticketId: data.ticketId,
        agentId: data.agentId,
        assignedById: data.assignedById,
        status: "ACTIVE",
      },
    });
  }
}

export const ticketRepository = new TicketRepository();
