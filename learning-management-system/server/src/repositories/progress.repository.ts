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
        completedAt: isCompleted ? new Date() : null,
      },
      update: {
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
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

  /**
   * The percentage is stored, so it goes stale the moment the lesson list
   * changes: a finished course that gains a lesson still read 100%, and a
   * course that loses a lesson a student had not reached kept the old number.
   */
  async recalculateCourseProgress(courseId: string): Promise<void> {
    const totalLessons = await prisma.lesson.count({ where: { courseId } });
    const rows = await prisma.courseProgress.findMany({ where: { courseId } });

    for (const row of rows) {
      const completedCount = await prisma.lessonProgress.count({
        where: {
          studentId: row.studentId,
          isCompleted: true,
          lesson: { courseId },
        },
      });

      const percentComplete =
        totalLessons > 0 ? parseFloat(((completedCount / totalLessons) * 100).toFixed(2)) : 0;
      const isCompleted = totalLessons > 0 && completedCount >= totalLessons;

      await prisma.courseProgress.update({
        where: { id: row.id },
        data: {
          percentComplete,
          isCompleted,
          completedAt: isCompleted ? row.completedAt ?? new Date() : null,
        },
      });
    }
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
