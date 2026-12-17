import { ShortLink } from '@prisma/client';
import { prisma } from '../config/database';

export class LinkRepository {
  async create(code: string, targetUrl: string, expiresAt: Date | null = null): Promise<ShortLink> {
    return prisma.shortLink.create({ data: { code, targetUrl, expiresAt } });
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

  async list(limit: number): Promise<ShortLink[]> {
    return prisma.shortLink.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
  }

  async count(): Promise<number> {
    return prisma.shortLink.count();
  }
}

export const linkRepository = new LinkRepository();
