import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult, buildOrderBy } from "../utils/pagination";
import { CreateReminderInput, UpdateReminderInput } from "../validators/workflow.validator";

export async function createReminder(userId: string, input: CreateReminderInput) {
  if (input.applicationId) {
    const app = await prisma.jobApplication.findFirst({
      where: { id: input.applicationId, userId },
    });
    if (!app) throw AppError.badRequest("Job application does not belong to user");
  }

  return prisma.reminder.create({
    data: {
      userId,
      applicationId: input.applicationId || null,
      title: input.title,
      remindAt: new Date(input.remindAt),
      status: input.status || "PENDING",
    },
    include: {
      application: {
        include: { company: true },
      },
    },
  });
}

export async function getReminders(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["remindAt", "createdAt"]);

  const where: any = { userId };

  if (query.applicationId) where.applicationId = query.applicationId as string;
  if (query.status) where.status = query.status as any;

  if (params.search) {
    where.title = { contains: params.search };
  }

  const [data, total] = await Promise.all([
    prisma.reminder.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy: buildOrderBy(params, { remindAt: "asc" }),
      include: {
        application: {
          include: { company: true },
        },
      },
    }),
    prisma.reminder.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function updateReminder(userId: string, reminderId: string, input: UpdateReminderInput) {
  const reminder = await prisma.reminder.findFirst({
    where: { id: reminderId, userId },
  });

  if (!reminder) throw AppError.notFound("Reminder not found");

  return prisma.reminder.update({
    where: { id: reminderId },
    data: {
      title: input.title,
      remindAt: input.remindAt ? new Date(input.remindAt) : undefined,
      status: input.status,
    },
  });
}

export async function dismissReminder(userId: string, reminderId: string) {
  return updateReminder(userId, reminderId, { status: "DISMISSED" });
}

export async function deleteReminder(userId: string, reminderId: string) {
  const reminder = await prisma.reminder.findFirst({
    where: { id: reminderId, userId },
  });

  if (!reminder) throw AppError.notFound("Reminder not found");

  await prisma.reminder.delete({
    where: { id: reminderId },
  });

  return { message: "Reminder deleted successfully" };
}
