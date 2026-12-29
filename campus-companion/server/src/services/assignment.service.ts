import { prisma } from '../config/prisma';
import { CreateAssignmentInput, UpdateAssignmentInput } from '../validation/assignment.validation';
import { httpError } from '../utils/errors';
import { getCourseRole, requireCourseMember } from './access';

const courseSummary = { select: { id: true, code: true, title: true, color: true } };

/** Course assignments plus the personal ones this user made. */
function visibleTo(userId: string) {
  return {
    OR: [{ userId }, { userId: null, course: { enrollments: { some: { userId } } } }],
  };
}

export async function getUserAssignments(userId: string, courseId?: string) {
  return prisma.assignment.findMany({
    where: {
      ...(courseId ? { courseId } : {}),
      ...visibleTo(userId),
    },
    include: { course: courseSummary },
    orderBy: { dueDate: 'asc' },
  });
}

export async function getAssignmentById(userId: string, assignmentId: string) {
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, ...visibleTo(userId) },
    include: { course: courseSummary },
  });

  if (!assignment) throw httpError(404, 'Assignment not found');
  return assignment;
}

export async function createAssignment(userId: string, input: CreateAssignmentInput) {
  // An instructor sets work for the course; a student's own assignment stays theirs.
  const role = await requireCourseMember(userId, input.courseId);

  return prisma.assignment.create({
    data: {
      courseId: input.courseId,
      userId: role === 'instructor' ? null : userId,
      title: input.title,
      description: input.description,
      dueDate: new Date(input.dueDate),
      priority: input.priority || 'medium',
      isCompleted: input.isCompleted ?? false,
    },
    include: { course: courseSummary },
  });
}

async function requireAssignmentWrite(userId: string, assignmentId: string) {
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    select: { id: true, userId: true, courseId: true },
  });

  if (!assignment) throw httpError(404, 'Assignment not found');

  // A personal assignment belongs to the student who made it, even inside a
  // course. The instructor cannot see it in their list, so it must not be
  // writable by id either: it answers 404, the same as the read.
  if (assignment.userId) {
    if (assignment.userId === userId) return assignment;
    throw httpError(404, 'Assignment not found');
  }

  const role = await getCourseRole(userId, assignment.courseId);
  if (role === 'instructor') return assignment;
  if (role) throw httpError(403, 'Only the course instructor can change that assignment');
  throw httpError(404, 'Assignment not found');
}

export async function updateAssignment(userId: string, assignmentId: string, input: UpdateAssignmentInput) {
  await requireAssignmentWrite(userId, assignmentId);

  return prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.dueDate !== undefined ? { dueDate: new Date(input.dueDate) } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.isCompleted !== undefined ? { isCompleted: input.isCompleted } : {}),
    },
    include: { course: courseSummary },
  });
}

export async function deleteAssignment(userId: string, assignmentId: string) {
  await requireAssignmentWrite(userId, assignmentId);
  await prisma.assignment.delete({ where: { id: assignmentId } });
  return { success: true, message: 'Assignment deleted successfully' };
}
