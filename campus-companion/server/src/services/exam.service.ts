import { prisma } from '../config/prisma';
import { CreateExamInput, UpdateExamInput } from '../validation/exam.validation';
import { httpError } from '../utils/errors';
import { requireCourseInstructor } from './access';

const courseSummary = { select: { id: true, code: true, title: true, color: true } };

export async function getUserExams(userId: string, courseId?: string) {
  return prisma.exam.findMany({
    where: {
      ...(courseId ? { courseId } : {}),
      course: { enrollments: { some: { userId } } },
    },
    include: { course: courseSummary },
    orderBy: { examDate: 'asc' },
  });
}

export async function getExamById(userId: string, examId: string) {
  const exam = await prisma.exam.findFirst({
    where: { id: examId, course: { enrollments: { some: { userId } } } },
    include: { course: courseSummary },
  });

  if (!exam) throw httpError(404, 'Exam not found');
  return exam;
}

export async function createExam(userId: string, input: CreateExamInput) {
  await requireCourseInstructor(userId, input.courseId);

  return prisma.exam.create({
    data: {
      courseId: input.courseId,
      title: input.title,
      description: input.description,
      examDate: new Date(input.examDate),
      location: input.location,
      durationMinutes: input.durationMinutes ?? 60,
    },
    include: { course: courseSummary },
  });
}

async function requireExamWrite(userId: string, examId: string) {
  const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { courseId: true } });
  if (!exam) throw httpError(404, 'Exam not found');
  await requireCourseInstructor(userId, exam.courseId);
}

export async function updateExam(userId: string, examId: string, input: UpdateExamInput) {
  await requireExamWrite(userId, examId);

  return prisma.exam.update({
    where: { id: examId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.examDate !== undefined ? { examDate: new Date(input.examDate) } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
    },
    include: { course: courseSummary },
  });
}

export async function deleteExam(userId: string, examId: string) {
  await requireExamWrite(userId, examId);
  await prisma.exam.delete({ where: { id: examId } });
  return { success: true, message: 'Exam deleted successfully' };
}
