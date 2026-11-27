import { prisma } from '../config/prisma';
import { Assignment } from '@prisma/client';

export class AssignmentRepository {
  async findById(id: string) {
    return prisma.assignment.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, instructorId: true, isPublished: true } },
        submissions: {
          include: {
            student: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
  }

  async findByCourseId(courseId: string) {
    return prisma.assignment.findMany({
      where: { courseId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { submissions: true } },
      },
    });
  }

  async create(data: {
    title: string;
    description: string;
    maxPoints?: number;
    dueDate?: Date;
    courseId: string;
    lessonId?: string;
  }): Promise<Assignment> {
    return prisma.assignment.create({
      data,
    });
  }

  async update(
    id: string,
    data: Partial<{ title: string; description: string; maxPoints: number; dueDate: Date; lessonId: string }>
  ): Promise<Assignment> {
    return prisma.assignment.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Assignment> {
    return prisma.assignment.delete({
      where: { id },
    });
  }
}
