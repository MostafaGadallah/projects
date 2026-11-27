import { prisma } from '../config/prisma';
import { CreateExamInput, UpdateExamInput } from '../validation/exam.validation';
import { CustomError } from '../middleware/errorHandler';

const mockExamStore = new Map<string, any>();

export async function getUserExams(userId: string, courseId?: string) {
  try {
    const exams = await prisma.exam.findMany({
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
      orderBy: { examDate: 'asc' },
    });
    if (exams && exams.length > 0) return exams;
  } catch (error) {
    // Fallback
  }

  const list = Array.from(mockExamStore.values());
  if (courseId) {
    return list.filter((e) => e.courseId === courseId);
  }
  return list;
}

export async function getExamById(userId: string, examId: string) {
  try {
    const exam = await prisma.exam.findFirst({
      where: { id: examId },
    });
    if (exam) return exam;
  } catch (error) {
    // Fallback
  }

  const mock = mockExamStore.get(examId);
  if (!mock) {
    const err: CustomError = new Error('Exam not found');
    err.statusCode = 404;
    throw err;
  }
  return mock;
}

export async function createExam(input: CreateExamInput) {
  try {
    const exam = await prisma.exam.create({
      data: {
        courseId: input.courseId,
        title: input.title,
        description: input.description,
        examDate: new Date(input.examDate),
        location: input.location,
        durationMinutes: input.durationMinutes || 60,
      },
    });
    return exam;
  } catch (dbError) {
    const newExam = {
      id: `exam_${Date.now()}`,
      courseId: input.courseId,
      title: input.title,
      description: input.description || null,
      examDate: new Date(input.examDate).toISOString(),
      location: input.location || null,
      durationMinutes: input.durationMinutes || 60,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockExamStore.set(newExam.id, newExam);
    return newExam;
  }
}

export async function updateExam(examId: string, input: UpdateExamInput) {
  try {
    const exam = await prisma.exam.update({
      where: { id: examId },
      data: {
        ...(input.title ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.examDate ? { examDate: new Date(input.examDate) } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      },
    });
    return exam;
  } catch (error) {
    const existing = mockExamStore.get(examId);
    if (!existing) {
      const err: CustomError = new Error('Exam not found');
      err.statusCode = 404;
      throw err;
    }
    const updated = { ...existing, ...input, updatedAt: new Date().toISOString() };
    mockExamStore.set(examId, updated);
    return updated;
  }
}

export async function deleteExam(examId: string) {
  try {
    await prisma.exam.delete({ where: { id: examId } });
  } catch (error) {
    mockExamStore.delete(examId);
  }
  return { success: true, message: 'Exam deleted successfully' };
}
