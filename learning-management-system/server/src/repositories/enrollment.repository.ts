import { prisma } from '../config/prisma';
import { Enrollment } from '@prisma/client';

export class EnrollmentRepository {
  async findUnique(studentId: string, courseId: string): Promise<Enrollment | null> {
    return prisma.enrollment.findUnique({
      where: {
        studentId_courseId: { studentId, courseId },
      },
    });
  }

  async findByStudentId(studentId: string) {
    return prisma.enrollment.findMany({
      where: { studentId },
      include: {
        course: {
          include: {
            instructor: { select: { id: true, name: true, email: true } },
            category: true,
            _count: { select: { lessons: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(studentId: string, courseId: string): Promise<Enrollment> {
    return prisma.enrollment.create({
      data: {
        studentId,
        courseId,
      },
      include: {
        course: true,
      },
    });
  }
}
