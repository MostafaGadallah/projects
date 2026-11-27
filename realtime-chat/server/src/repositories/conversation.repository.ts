import { prisma } from '../config/prisma';

export const conversationRepository = {
  findExistingOneToOne: async (userId1: string, userId2: string) => {
    // Find conversations where both userId1 and userId2 are members
    const conversations = await prisma.conversation.findMany({
      where: {
        AND: [
          { members: { some: { userId: userId1 } } },
          { members: { some: { userId: userId2 } } },
        ],
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                bio: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    // Find the one that has exactly 2 members (1-to-1 conversation)
    return conversations.find((conv: { members: any[] }) => conv.members.length === 2) || null;
  },

  createOneToOne: async (userId1: string, userId2: string) => {
    return prisma.conversation.create({
      data: {
        members: {
          create: [{ userId: userId1 }, { userId: userId2 }],
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                bio: true,
              },
            },
          },
        },
        messages: {
          take: 1,
        },
      },
    });
  },

  getUserConversations: async (userId: string) => {
    return prisma.conversation.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                bio: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  },

  findConversationById: async (conversationId: string) => {
    return prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                bio: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });
  },

  isMember: async (conversationId: string, userId: string): Promise<boolean> => {
    const member = await prisma.conversationMember.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
    });
    return !!member;
  },
};
