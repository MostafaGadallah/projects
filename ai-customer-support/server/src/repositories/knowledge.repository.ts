import { prisma } from "../config/prisma";
import { ArticleStatus } from "../types";

export interface KnowledgeFilterOptions {
  page?: number;
  limit?: number;
  status?: ArticleStatus;
  categoryId?: string;
  search?: string;
  tag?: string;
}

export class KnowledgeRepository {
  async findById(id: string) {
    return prisma.knowledgeArticle.findUnique({
      where: { id },
      include: {
        category: true,
        createdBy: { select: { id: true, name: true, email: true } },
        updatedBy: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async findBySlug(slug: string) {
    return prisma.knowledgeArticle.findUnique({
      where: { slug },
      include: {
        category: true,
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async findAll(options: KnowledgeFilterOptions) {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (options.status) where.status = options.status;
    if (options.categoryId) where.categoryId = options.categoryId;
    if (options.tag) where.tags = { contains: options.tag };
    if (options.search) {
      where.OR = [
        { title: { contains: options.search } },
        { content: { contains: options.search } },
        { tags: { contains: options.search } },
      ];
    }

    const [total, data] = await Promise.all([
      prisma.knowledgeArticle.count({ where }),
      prisma.knowledgeArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
        include: {
          category: true,
          createdBy: { select: { id: true, name: true } },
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

  async create(data: {
    title: string;
    slug: string;
    content: string;
    categoryId: string;
    status?: ArticleStatus;
    tags?: string;
    createdById: string;
  }) {
    return prisma.knowledgeArticle.create({
      data: {
        title: data.title,
        slug: data.slug,
        content: data.content,
        categoryId: data.categoryId,
        status: data.status || ArticleStatus.DRAFT,
        tags: data.tags || "",
        createdById: data.createdById,
      },
      include: {
        category: true,
      },
    });
  }

  async update(id: string, data: any) {
    return prisma.knowledgeArticle.update({
      where: { id },
      data,
      include: {
        category: true,
      },
    });
  }

  async delete(id: string) {
    return prisma.knowledgeArticle.delete({
      where: { id },
    });
  }
}

export const knowledgeRepository = new KnowledgeRepository();
