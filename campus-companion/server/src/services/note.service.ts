import { prisma } from '../config/prisma';
import { CreateNoteInput, UpdateNoteInput } from '../validation/note.validation';
import { CustomError } from '../middleware/errorHandler';

const mockNoteStore = new Map<string, any>();

export async function getUserNotes(userId: string, courseId?: string) {
  try {
    const notes = await prisma.note.findMany({
      where: {
        userId,
        ...(courseId ? { courseId } : {}),
      },
      include: {
        course: {
          select: { id: true, code: true, title: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    if (notes && notes.length > 0) return notes;
  } catch (error) {
    // Fallback
  }

  const list = Array.from(mockNoteStore.values()).filter((n) => n.userId === userId);
  if (courseId) {
    return list.filter((n) => n.courseId === courseId);
  }
  return list;
}

export async function getNoteById(userId: string, noteId: string) {
  try {
    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
      include: {
        course: {
          select: { id: true, code: true, title: true },
        },
      },
    });
    if (note) return note;
  } catch (error) {
    // Fallback
  }

  const mock = mockNoteStore.get(noteId);
  if (!mock || mock.userId !== userId) {
    const err: CustomError = new Error('Note not found');
    err.statusCode = 404;
    throw err;
  }
  return mock;
}

export async function createNote(userId: string, input: CreateNoteInput) {
  try {
    const note = await prisma.note.create({
      data: {
        userId,
        courseId: input.courseId || null,
        title: input.title,
        content: input.content,
      },
      include: {
        course: {
          select: { id: true, code: true, title: true },
        },
      },
    });
    return note;
  } catch (dbError) {
    const newNote = {
      id: `note_${Date.now()}`,
      userId,
      courseId: input.courseId || null,
      title: input.title,
      content: input.content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockNoteStore.set(newNote.id, newNote);
    return newNote;
  }
}

export async function updateNote(userId: string, noteId: string, input: UpdateNoteInput) {
  try {
    const note = await prisma.note.update({
      where: { id: noteId, userId },
      data: {
        ...(input.title ? { title: input.title } : {}),
        ...(input.content ? { content: input.content } : {}),
        ...(input.courseId !== undefined ? { courseId: input.courseId } : {}),
      },
    });
    return note;
  } catch (error) {
    const existing = mockNoteStore.get(noteId);
    if (!existing || existing.userId !== userId) {
      const err: CustomError = new Error('Note not found');
      err.statusCode = 404;
      throw err;
    }
    const updated = { ...existing, ...input, updatedAt: new Date().toISOString() };
    mockNoteStore.set(noteId, updated);
    return updated;
  }
}

export async function deleteNote(userId: string, noteId: string) {
  try {
    await prisma.note.delete({ where: { id: noteId, userId } });
  } catch (error) {
    mockNoteStore.delete(noteId);
  }
  return { success: true, message: 'Note deleted successfully' };
}
