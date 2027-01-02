import { prisma } from '../config/prisma';
import { CreateNoteInput, UpdateNoteInput } from '../validation/note.validation';
import { httpError } from '../utils/errors';
import { requireCourseMember } from './access';

const courseSummary = { select: { id: true, code: true, title: true } };

export async function getUserNotes(userId: string, courseId?: string) {
  return prisma.note.findMany({
    where: { userId, ...(courseId ? { courseId } : {}) },
    include: { course: courseSummary },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getNoteById(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
    include: { course: courseSummary },
  });

  if (!note) throw httpError(404, 'Note not found');
  return note;
}

export async function createNote(userId: string, input: CreateNoteInput) {
  // A note can be filed against a course only if you are in that course.
  if (input.courseId) await requireCourseMember(userId, input.courseId);

  return prisma.note.create({
    data: {
      userId,
      // An empty courseId is "no course", not a course with an empty id: the
      // mobile client sends "" for the unfiled option and the foreign key
      // answered it with a 500.
      courseId: input.courseId || null,
      title: input.title,
      content: input.content,
    },
    include: { course: courseSummary },
  });
}

export async function updateNote(userId: string, noteId: string, input: UpdateNoteInput) {
  await getNoteById(userId, noteId);
  if (input.courseId) await requireCourseMember(userId, input.courseId);

  return prisma.note.update({
    where: { id: noteId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined ? { content: input.content } : {}),
      ...(input.courseId !== undefined ? { courseId: input.courseId || null } : {}),
    },
    include: { course: courseSummary },
  });
}

export async function deleteNote(userId: string, noteId: string) {
  await getNoteById(userId, noteId);
  await prisma.note.delete({ where: { id: noteId } });
  return { success: true, message: 'Note deleted successfully' };
}
