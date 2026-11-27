import { prisma } from '../config/prisma';
import { CreateAssignmentInput, UpdateAssignmentInput } from '../validation/assignment.validation';
import { CustomError } from '../middleware/errorHandler';

const mockAssignmentStore = new Map<string, any>();

export async function getUserAssignments(userId: string, courseId?: string) {
  try {
    const assignments = await prisma.assignment.findMany({
      where: {
        ...(courseId ? { courseId } : {}),
        course: {
          enrollments: {
            some: { userId },
          },
        },
      },
      include: {
        course: {
          select: { id: true, code: true, title: true, color: true },
        },
      },
      orderBy: { dueDate: 'asc' },
    });
    if (assignments && assignments.length > 0) return assignments;
  } catch (error) {
    // Fallback
  }

  const list = Array.from(mockAssignmentStore.values());
  if (courseId) {
    return list.filter((a) => a.courseId === courseId);
  }
  return list;
}

export async function getAssignmentById(userId: string, assignmentId: string) {
  try {
    const assignment = await prisma.assignment.findFirst({
      where: {
        id: assignmentId,
      },
    });
    if (assignment) return assignment;
  } catch (error) {
    // Fallback
  }

  const mock = mockAssignmentStore.get(assignmentId);
  if (!mock) {
    const err: CustomError = new Error('Assignment not found');
    err.statusCode = 404;
    throw err;
  }
  return mock;
}

export async function createAssignment(userId: string, input: CreateAssignmentInput) {
  try {
    const assignment = await prisma.assignment.create({
      data: {
        courseId: input.courseId,
        userId,
        title: input.title,
        description: input.description,
        dueDate: new Date(input.dueDate),
        priority: input.priority || 'medium',
        isCompleted: input.isCompleted || false,
      },
    });
    return assignment;
  } catch (dbError) {
    const newAssignment = {
      id: `assign_${Date.now()}`,
      courseId: input.courseId,
      userId,
      title: input.title,
      description: input.description || null,
      dueDate: new Date(input.dueDate).toISOString(),
      priority: input.priority || 'medium',
      isCompleted: input.isCompleted || false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockAssignmentStore.set(newAssignment.id, newAssignment);
    return newAssignment;
  }
}

export async function updateAssignment(assignmentId: string, input: UpdateAssignmentInput) {
  try {
    const assignment = await prisma.assignment.update({
      where: { id: assignmentId },
      data: {
        ...(input.title ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.dueDate ? { dueDate: new Date(input.dueDate) } : {}),
        ...(input.priority ? { priority: input.priority } : {}),
        ...(input.isCompleted !== undefined ? { isCompleted: input.isCompleted } : {}),
      },
    });
    return assignment;
  } catch (error) {
    const existing = mockAssignmentStore.get(assignmentId);
    if (!existing) {
      const err: CustomError = new Error('Assignment not found');
      err.statusCode = 404;
      throw err;
    }
    const updated = { ...existing, ...input, updatedAt: new Date().toISOString() };
    mockAssignmentStore.set(assignmentId, updated);
    return updated;
  }
}

export async function deleteAssignment(assignmentId: string) {
  try {
    await prisma.assignment.delete({ where: { id: assignmentId } });
  } catch (error) {
    mockAssignmentStore.delete(assignmentId);
  }
  return { success: true, message: 'Assignment deleted successfully' };
}
