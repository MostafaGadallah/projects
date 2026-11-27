import { prisma } from "../config/prisma";
import { MessageType, SenderType } from "../types";

export class MessageRepository {
  async createMessage(data: {
    ticketId: string;
    senderId?: string;
    senderType: SenderType;
    content: string;
    messageType?: MessageType;
    isInternal?: boolean;
  }) {
    return prisma.ticketMessage.create({
      data: {
        ticketId: data.ticketId,
        senderId: data.senderId,
        senderType: data.senderType,
        content: data.content,
        messageType: data.messageType || MessageType.TEXT,
        isInternal: data.isInternal || false,
      },
      include: {
        sender: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });
  }

  async findMessagesByTicket(ticketId: string, includeInternal = false) {
    return prisma.ticketMessage.findMany({
      where: {
        ticketId,
        ...(includeInternal ? {} : { isInternal: false }),
      },
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });
  }
}

export const messageRepository = new MessageRepository();
