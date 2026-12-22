import { ShortLink } from '@prisma/client';
import { prisma } from '../config/database';

export class LinkRepository {
  async create(
    code: string,
    targetUrl: string,
    expiresAt: Date | null = null,
    userId: string | null = null
  ): Promise<ShortLink> {
    return prisma.shortLink.create({ data: { code, targetUrl, expiresAt, userId } });
  }

  async findByCode(code: string): Promise<ShortLink | null> {
    return prisma.shortLink.findUnique({ where: { code } });
  }

  async registerVisit(id: string): Promise<ShortLink> {
    return prisma.shortLink.update({
      where: { id },
      data: { clicks: { increment: 1 }, lastAccessedAt: new Date() },
    });
  }

  /** The public gallery: links made without an account, newest first. */
  async listPublicPage(skip: number, take: number): Promise<ShortLink[]> {
    return prisma.shortLink.findMany({
      where: { userId: null },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  async countPublic(): Promise<number> {
    return prisma.shortLink.count({ where: { userId: null } });
  }

  async listByUser(userId: string, skip: number, take: number): Promise<ShortLink[]> {
    return prisma.shortLink.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  async countByUser(userId: string): Promise<number> {
    return prisma.shortLink.count({ where: { userId } });
  }

  async deleteById(id: string): Promise<void> {
    await prisma.shortLink.delete({ where: { id } });
  }
}

export const linkRepository = new LinkRepository();
