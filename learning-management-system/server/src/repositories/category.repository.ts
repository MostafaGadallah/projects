import { prisma } from '../config/prisma';
import { Category } from '@prisma/client';

export class CategoryRepository {
  async findAll(): Promise<Category[]> {
    return prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findById(id: string): Promise<Category | null> {
    return prisma.category.findUnique({
      where: { id },
    });
  }

  async findByName(name: string): Promise<Category | null> {
    return prisma.category.findUnique({
      where: { name },
    });
  }

  async create(data: { name: string; slug: string; description?: string }): Promise<Category> {
    return prisma.category.create({
      data,
    });
  }

  async update(id: string, data: { name?: string; slug?: string; description?: string }): Promise<Category> {
    return prisma.category.update({
      where: { id },
      data,
    });
  }

  async countCourses(id: string): Promise<number> {
    return prisma.course.count({ where: { categoryId: id } });
  }

  async delete(id: string): Promise<Category> {
    return prisma.category.delete({
      where: { id },
    });
  }
}
