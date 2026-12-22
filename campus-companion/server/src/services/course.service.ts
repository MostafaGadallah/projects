import { prisma } from '../config/prisma';
import { CreateCourseInput, UpdateCourseInput } from '../validation/course.validation';
import { httpError, rethrowPrisma } from '../utils/errors';
import { requireCourseInstructor, requireCourseMember } from './access';

const courseCounts = {
  _count: { select: { assignments: true, exams: true, enrollments: true } },
};

export async function getUserCourses(userId: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: { course: { include: courseCounts } },
    orderBy: { enrolledAt: 'desc' },
  });

  return enrollments.map((enrollment) => ({ ...enrollment.course, role: enrollment.role }));
}

export async function getCourseById(userId: string, courseId: string) {
  await requireCourseMember(userId, courseId);

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      assignments: { orderBy: { dueDate: 'asc' } },
      exams: { orderBy: { examDate: 'asc' } },
      scheduleEvents: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
      _count: { select: { enrollments: true } },
    },
  });

  if (!course) throw httpError(404, 'Course not found');
  return course;
}

export async function createCourse(userId: string, input: CreateCourseInput) {
  try {
    // Whoever creates the course teaches it.
    return await prisma.course.create({
      data: {
        ...input,
        enrollments: { create: { userId, role: 'instructor' } },
      },
    });
  } catch (error) {
    return rethrowPrisma(error, 'A course with that code already exists');
  }
}

export async function updateCourse(userId: string, courseId: string, input: UpdateCourseInput) {
  await requireCourseInstructor(userId, courseId);

  try {
    return await prisma.course.update({ where: { id: courseId }, data: input });
  } catch (error) {
    return rethrowPrisma(error, 'A course with that code already exists');
  }
}

export async function deleteCourse(userId: string, courseId: string) {
  await requireCourseInstructor(userId, courseId);
  await prisma.course.delete({ where: { id: courseId } });
  return { success: true, message: 'Course deleted successfully' };
}

export async function enrollUserInCourse(userId: string, courseId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
  if (!course) throw httpError(404, 'Course not found');

  try {
    return await prisma.enrollment.create({
      data: { userId, courseId, role: 'student' },
      include: { course: { include: courseCounts } },
    });
  } catch (error) {
    return rethrowPrisma(error, 'You are already enrolled in that course');
  }
}

export async function unenrollUserFromCourse(userId: string, courseId: string) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    select: { role: true },
  });

  if (!enrollment) throw httpError(404, 'You are not enrolled in that course');
  if (enrollment.role === 'instructor') {
    throw httpError(400, 'A course instructor cannot unenroll from their own course');
  }

  await prisma.enrollment.delete({ where: { userId_courseId: { userId, courseId } } });
  return { success: true, message: 'Unenrolled from course successfully' };
}
