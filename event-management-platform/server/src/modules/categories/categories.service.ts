import { prisma } from '../../config/prisma';
import { CreateCategoryInput, UpdateCategoryInput } from './categories.validator';
import { ConflictError, NotFoundError } from '../../utils/errors';

export class CategoriesService {
  static async create(input: CreateCategoryInput) {
    const existingName = await prisma.category.findUnique({ where: { name: input.name } });
    if (existingName) {
      throw new ConflictError('Category with this name already exists', 'CATEGORY_NAME_EXISTS');
    }

    const existingSlug = await prisma.category.findUnique({ where: { slug: input.slug } });
    if (existingSlug) {
      throw new ConflictError('Category with this slug already exists', 'CATEGORY_SLUG_EXISTS');
    }

    return prisma.category.create({
      data: input,
    });
  }

  static async listAll() {
    return prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
  }

  static async getById(id: string) {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new NotFoundError('Category not found', 'CATEGORY_NOT_FOUND');
    }
    return category;
  }

  static async update(id: string, input: UpdateCategoryInput) {
    await this.getById(id);

    if (input.name) {
      const existingName = await prisma.category.findFirst({
        where: { name: input.name, NOT: { id } },
      });
      if (existingName) {
        throw new ConflictError('Category name already in use', 'CATEGORY_NAME_EXISTS');
      }
    }

    if (input.slug) {
      const existingSlug = await prisma.category.findFirst({
        where: { slug: input.slug, NOT: { id } },
      });
      if (existingSlug) {
        throw new ConflictError('Category slug already in use', 'CATEGORY_SLUG_EXISTS');
      }
    }

    return prisma.category.update({
      where: { id },
      data: input,
    });
  }

  static async delete(id: string) {
    await this.getById(id);

    // Event.categoryId is a required relation with no cascade, so deleting a
    // category that still holds events fails at the database level and used to
    // surface as a 500. Answer with a clear conflict instead.
    const events = await prisma.event.count({ where: { categoryId: id } });
    if (events > 0) {
      throw new ConflictError(
        `This category still has ${events} event(s). Move or delete them first.`,
        'CATEGORY_HAS_EVENTS'
      );
    }

    return prisma.category.delete({ where: { id } });
  }
}
