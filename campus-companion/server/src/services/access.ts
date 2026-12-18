import { prisma } from '../config/prisma';
import { httpError } from '../utils/errors';

export type CourseRole = 'instructor' | 'student';

export async function getCourseRole(userId: string, courseId: string): Promise<CourseRole | null> {
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    select: { role: true },
  });
  return (enrollment?.role as CourseRole) ?? null;
}

/** A course you are not enrolled in is a 404, so its existence stays private. */
export async function requireCourseMember(userId: string, courseId: string): Promise<CourseRole> {
  const role = await getCourseRole(userId, courseId);
  if (!role) throw httpError(404, 'Course not found');
  return role;
}

export async function requireCourseInstructor(userId: string, courseId: string): Promise<CourseRole> {
  const role = await getCourseRole(userId, courseId);
  if (!role) throw httpError(404, 'Course not found');
  if (role !== 'instructor') throw httpError(403, 'Only the course instructor can do that');
  return role;
}
