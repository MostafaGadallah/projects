import { prisma } from '../config/prisma';
import { containsInsensitive } from '../utils/search';
import { Course, Prisma } from '@prisma/client';

export interface CourseFilterOptions {
  page: number;
  limit: number;
  search?: string;
  categoryId?: string;
  isPublished?: boolean;
  instructorId?: string;
  /**
   * Show the published catalogue plus this instructor's own drafts. Another
   * instructor's unpublished course answers 403 by id, so it must not be
   * listed either.
   */
  publishedOrOwnedBy?: string;
}

export class CourseRepository {
  async findById(id: string) {
    return prisma.course.findUnique({
      where: { id },
      include: {
        instructor: {
          select: { id: true, name: true, email: true, role: true },
        },
        category: true,
        lessons: {
          orderBy: { order: 'asc' },
          select: { id: true, title: true, order: true, createdAt: true },
        },
        assignments: {
          select: { id: true, title: true, maxPoints: true, dueDate: true },
        },
        quizzes: {
          select: { id: true, title: true, passingScore: true },
        },
        _count: {
          select: { enrollments: true, lessons: true },
        },
      },
    });
  }

  async findMany(options: CourseFilterOptions) {
    const { page, limit, search, categoryId, isPublished, instructorId, publishedOrOwnedBy } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.CourseWhereInput = {};

    if (isPublished !== undefined) {
      where.isPublished = isPublished;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (instructorId) {
      where.instructorId = instructorId;
    }

    if (publishedOrOwnedBy) {
      where.AND = [{ OR: [{ isPublished: true }, { instructorId: publishedOrOwnedBy }] }];
    }

    if (search) {
      where.OR = [
        { title: containsInsensitive(search) },
        { description: containsInsensitive(search) },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          instructor: {
            select: { id: true, name: true, email: true },
          },
          category: true,
          _count: {
            select: { lessons: true, enrollments: true },
          },
        },
      }),
      prisma.course.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(data: { title: string; description: string; categoryId: string; instructorId: string; isPublished?: boolean }): Promise<Course> {
    return prisma.course.create({
      data,
      include: {
        category: true,
        instructor: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async update(id: string, data: Partial<{ title: string; description: string; categoryId: string; isPublished: boolean }>): Promise<Course> {
    return prisma.course.update({
      where: { id },
      data,
      include: {
        category: true,
        instructor: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async delete(id: string): Promise<Course> {
    return prisma.course.delete({
      where: { id },
    });
  }
}
