import { prisma } from '../config/prisma';
import { LessonProgress, CourseProgress } from '@prisma/client';

export class ProgressRepository {
  async findLessonProgress(studentId: string, lessonId: string): Promise<LessonProgress | null> {
    return prisma.lessonProgress.findUnique({
      where: {
        studentId_lessonId: { studentId, lessonId },
      },
    });
  }

  async upsertLessonProgress(studentId: string, lessonId: string, isCompleted: boolean): Promise<LessonProgress> {
    return prisma.lessonProgress.upsert({
      where: {
        studentId_lessonId: { studentId, lessonId },
      },
      create: {
        studentId,
        lessonId,
        isCompleted,
        completedAt: new Date(),
      },
      update: {
        isCompleted,
        completedAt: new Date(),
      },
    });
  }

  async countCompletedLessonsInCourse(studentId: string, courseId: string): Promise<number> {
    return prisma.lessonProgress.count({
      where: {
        studentId,
        isCompleted: true,
        lesson: { courseId },
      },
    });
  }

  async findCourseProgress(studentId: string, courseId: string): Promise<CourseProgress | null> {
    return prisma.courseProgress.findUnique({
      where: {
        studentId_courseId: { studentId, courseId },
      },
    });
  }

  async upsertCourseProgress(
    studentId: string,
    courseId: string,
    percentComplete: number,
    isCompleted: boolean
  ): Promise<CourseProgress> {
    return prisma.courseProgress.upsert({
      where: {
        studentId_courseId: { studentId, courseId },
      },
      create: {
        studentId,
        courseId,
        percentComplete,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
      update: {
        percentComplete,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      },
    });
  }

  async getCompletedLessonIdsForStudent(studentId: string, courseId: string): Promise<string[]> {
    const records = await prisma.lessonProgress.findMany({
      where: {
        studentId,
        isCompleted: true,
        lesson: { courseId },
      },
      select: { lessonId: true },
    });
    return records.map((r) => r.lessonId);
  }
}
