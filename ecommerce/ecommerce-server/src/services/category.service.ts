import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';

export class CategoryService {
  static async getAll() {
    return prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  static async getById(id: string) {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      throw ApiError.notFound('Category not found');
    }

    return category;
  }

  static async create(data: { name: string; slug: string; description?: string }) {
    const existing = await prisma.category.findFirst({
      where: {
        OR: [{ name: data.name }, { slug: data.slug }],
      },
    });

    if (existing) {
      throw ApiError.conflict('Category name or slug already exists');
    }

    return prisma.category.create({ data });
  }

  static async update(
    id: string,
    data: { name?: string; slug?: string; description?: string }
  ) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw ApiError.notFound('Category not found');
    }

    if (data.slug || data.name) {
      const duplicate = await prisma.category.findFirst({
        where: {
          NOT: { id },
          OR: [
            ...(data.name ? [{ name: data.name }] : []),
            ...(data.slug ? [{ slug: data.slug }] : []),
          ],
        },
      });

      if (duplicate) {
        throw ApiError.conflict('Category name or slug is already taken');
      }
    }

    return prisma.category.update({
      where: { id },
      data,
    });
  }

  static async delete(id: string) {
    const existing = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) {
      throw ApiError.notFound('Category not found');
    }

    // The schema cascades a category delete into its products, which would wipe
    // products (and their reviews) without warning. Refuse instead.
    if (existing._count.products > 0) {
      throw ApiError.conflict(
        `This category still has ${existing._count.products} product(s). Move or delete them first.`
      );
    }

    return prisma.category.delete({ where: { id } });
  }
}
