import { prisma } from '../db/prisma';

export class ProjectRepository {
  async create(data: { name: string; description?: string; ownerId: string }) {
    return prisma.apiProject.create({
      data: {
        name: data.name,
        description: data.description,
        ownerId: data.ownerId,
        rateLimitPolicy: {
          create: {
            requestsPerWindow: 100,
            windowSeconds: 60,
            enabled: true,
          },
        },
      },
      include: {
        rateLimitPolicy: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.apiProject.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
          },
        },
        rateLimitPolicy: true,
        _count: {
          select: {
            apiKeys: true,
            requestLogs: true,
          },
        },
      },
    });
  }

  async findByOwnerId(ownerId: string) {
    return prisma.apiProject.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
      include: {
        rateLimitPolicy: true,
        _count: {
          select: {
            apiKeys: true,
            requestLogs: true,
          },
        },
      },
    });
  }

  async findAll(skip: number = 0, take: number = 50) {
    const [total, projects] = await Promise.all([
      prisma.apiProject.count(),
      prisma.apiProject.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          rateLimitPolicy: true,
          _count: {
            select: {
              apiKeys: true,
              requestLogs: true,
            },
          },
        },
      }),
    ]);
    return { total, projects };
  }

  async update(id: string, data: { name?: string; description?: string; status?: 'ACTIVE' | 'DISABLED' }) {
    return prisma.apiProject.update({
      where: { id },
      data,
      include: {
        rateLimitPolicy: true,
      },
    });
  }

  async delete(id: string) {
    return prisma.apiProject.delete({
      where: { id },
    });
  }
}
