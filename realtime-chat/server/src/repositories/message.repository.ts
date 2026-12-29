import { prisma } from '../config/prisma';

export const messageRepository = {
  createMessage: async (data: { conversationId: string; senderId: string; content: string }) => {
    // Transaction to create message and bump conversation updatedAt timestamp
    const [message] = await prisma.$transaction([
      prisma.message.create({
        data,
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      }),
      prisma.conversation.update({
        where: { id: data.conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);
    return message;
  },

  getMessagesByConversation: async (
    conversationId: string,
    page: number = 1,
    limit: number = 30
  ) => {
    const skip = (page - 1) * limit;

    const [total, messages] = await prisma.$transaction([
      prisma.message.count({
        where: { conversationId },
      }),
      prisma.message.findMany({
        where: { conversationId },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
        // `id` breaks the tie: messages written in the same millisecond (a
        // seed, a burst of sends) otherwise came back in a different order on
        // each page request, so paging could repeat one and skip another.
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: limit,
      }),
    ]);

    return {
      messages: messages.reverse(), // return in chronological order for UI display
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  findMessageById: async (messageId: string) => {
    return prisma.message.findUnique({
      where: { id: messageId },
    });
  },

  markAsRead: async (messageId: string) => {
    return prisma.message.update({
      where: { id: messageId },
      data: { readAt: new Date() },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    });
  },
};
