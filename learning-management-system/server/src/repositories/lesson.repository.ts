import { prisma } from '../config/prisma';
import { Lesson } from '@prisma/client';

export class LessonRepository {
  async findById(id: string) {
    return prisma.lesson.findUnique({
      where: { id },
      include: {
        course: {
          select: { id: true, instructorId: true, isPublished: true },
        },
      },
    });
  }

  async findByCourseId(courseId: string): Promise<Lesson[]> {
    return prisma.lesson.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
    });
  }

  async getMaxOrder(courseId: string): Promise<number> {
    const lastLesson = await prisma.lesson.findFirst({
      where: { courseId },
      orderBy: { order: 'desc' },
      select: { order: true },
    });
    return lastLesson ? lastLesson.order : 0;
  }

  async create(data: { title: string; content: string; order: number; courseId: string }): Promise<Lesson> {
    return prisma.lesson.create({
      data,
    });
  }

  async update(id: string, data: Partial<{ title: string; content: string; order: number }>): Promise<Lesson> {
    return prisma.lesson.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Lesson> {
    return prisma.lesson.delete({
      where: { id },
    });
  }
}
