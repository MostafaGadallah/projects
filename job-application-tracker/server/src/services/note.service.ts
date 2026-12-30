import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult, buildOrderBy } from "../utils/pagination";
import { CreateNoteInput, UpdateNoteInput } from "../validators/workflow.validator";
import { logActivity } from "./activity.service";

export async function createNote(userId: string, input: CreateNoteInput) {
  if (input.applicationId) {
    const app = await prisma.jobApplication.findFirst({
      where: { id: input.applicationId, userId },
    });
    if (!app) throw AppError.badRequest("Job application does not belong to user");
  }

  if (input.companyId) {
    const company = await prisma.company.findFirst({
      where: { id: input.companyId, userId },
    });
    if (!company) throw AppError.badRequest("Company does not belong to user");
  }

  if (input.interviewId) {
    const interview = await prisma.interview.findFirst({
      where: { id: input.interviewId, application: { userId } },
    });
    if (!interview) throw AppError.badRequest("Interview does not belong to user");
  }

  const note = await prisma.note.create({
    data: {
      userId,
      applicationId: input.applicationId || null,
      companyId: input.companyId || null,
      interviewId: input.interviewId || null,
      content: input.content,
    },
  });

  if (input.applicationId) {
    await logActivity({
      userId,
      applicationId: input.applicationId,
      action: "NOTE_CREATED",
      entityType: "Note",
      entityId: note.id,
    });
  }

  return note;
}

export async function getNotes(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["createdAt"]);

  const where: any = { userId };

  if (query.applicationId) where.applicationId = query.applicationId as string;
  if (query.companyId) where.companyId = query.companyId as string;
  if (query.interviewId) where.interviewId = query.interviewId as string;

  if (params.search) {
    where.content = { contains: params.search };
  }

  const [data, total] = await Promise.all([
    prisma.note.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy: buildOrderBy(params, { createdAt: "desc" }),
    }),
    prisma.note.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function getNoteById(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });

  if (!note) throw AppError.notFound("Note not found");

  return note;
}

export async function updateNote(userId: string, noteId: string, input: UpdateNoteInput) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });

  if (!note) throw AppError.notFound("Note not found");

  return prisma.note.update({
    where: { id: noteId },
    data: { content: input.content },
  });
}

export async function deleteNote(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });

  if (!note) throw AppError.notFound("Note not found");

  await prisma.note.delete({
    where: { id: noteId },
  });

  return { message: "Note deleted successfully" };
}
