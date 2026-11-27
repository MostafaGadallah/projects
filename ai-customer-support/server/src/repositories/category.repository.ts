import { prisma } from "../config/prisma";

export class CategoryRepository {
  async findAll(activeOnly = false) {
    return prisma.category.findMany({
      where: activeOnly ? { active: true } : {},
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { tickets: true, knowledgeArticles: true },
        },
      },
    });
  }

  async findById(id: string) {
    return prisma.category.findUnique({
      where: { id },
    });
  }

  async findBySlug(slug: string) {
    return prisma.category.findUnique({
      where: { slug },
    });
  }

  async create(data: { name: string; slug: string; description?: string; active?: boolean }) {
    return prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        active: data.active ?? true,
      },
    });
  }

  async update(id: string, data: { name?: string; slug?: string; description?: string; active?: boolean }) {
    return prisma.category.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return prisma.category.delete({
      where: { id },
    });
  }
}

export const categoryRepository = new CategoryRepository();
