import { prisma } from '../db/prisma';

export class ApiKeyRepository {
  async create(data: {
    projectId: string;
    name: string;
    keyPrefix: string;
    keyHash: string;
    expiresAt?: Date;
  }) {
    return prisma.apiKey.create({
      data: {
        projectId: data.projectId,
        name: data.name,
        keyPrefix: data.keyPrefix,
        keyHash: data.keyHash,
        expiresAt: data.expiresAt,
        status: 'ACTIVE',
      },
      select: {
        id: true,
        projectId: true,
        name: true,
        keyPrefix: true,
        status: true,
        expiresAt: true,
        lastUsedAt: true,
        createdAt: true,
      },
    });
  }

  async findByHash(keyHash: string) {
    return prisma.apiKey.findUnique({
      where: { keyHash },
      include: {
        project: {
          include: {
            owner: true,
            rateLimitPolicy: true,
          },
        },
      },
    });
  }

  async findById(id: string) {
    return prisma.apiKey.findUnique({
      where: { id },
      include: {
        project: true,
      },
    });
  }

  async findByProjectId(projectId: string) {
    return prisma.apiKey.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        projectId: true,
        name: true,
        keyPrefix: true,
        status: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
        revokedAt: true,
      },
    });
  }

  async revoke(id: string) {
    return prisma.apiKey.update({
      where: { id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
      },
      select: {
        id: true,
        projectId: true,
        name: true,
        keyPrefix: true,
        status: true,
        revokedAt: true,
      },
    });
  }

  async delete(id: string) {
    return prisma.apiKey.delete({
      where: { id },
    });
  }

  async updateLastUsed(id: string) {
    return prisma.apiKey.update({
      where: { id },
      data: { lastUsedAt: new Date() },
    });
  }
}
