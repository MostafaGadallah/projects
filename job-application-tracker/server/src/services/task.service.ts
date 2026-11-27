import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult } from "../utils/pagination";
import { CreateTaskInput, UpdateTaskInput } from "../validators/workflow.validator";
import { logActivity } from "./activity.service";

export async function createTask(userId: string, input: CreateTaskInput) {
  if (input.applicationId) {
    const app = await prisma.jobApplication.findFirst({
      where: { id: input.applicationId, userId },
    });
    if (!app) throw AppError.badRequest("Job application does not belong to user");
  }

  const task = await prisma.task.create({
    data: {
      userId,
      applicationId: input.applicationId || null,
      title: input.title,
      description: input.description || null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      priority: input.priority || "MEDIUM",
      status: input.status || "PENDING",
    },
    include: {
      application: {
        include: { company: true },
      },
    },
  });

  await logActivity({
    userId,
    applicationId: task.applicationId || undefined,
    action: "TASK_CREATED",
    entityType: "Task",
    entityId: task.id,
    metadata: { title: task.title, priority: task.priority },
  });

  return task;
}

export async function getTasks(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["dueDate", "createdAt", "priority", "status"]);

  const where: any = { userId };

  if (query.applicationId) where.applicationId = query.applicationId as string;
  if (query.status) where.status = query.status as any;
  if (query.priority) where.priority = query.priority as any;

  if (params.search) {
    where.OR = [
      { title: { contains: params.search } },
      { description: { contains: params.search } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.task.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy: params.sortBy ? { [params.sortBy]: params.sortOrder } : { createdAt: "desc" },
      include: {
        application: {
          include: { company: true },
        },
      },
    }),
    prisma.task.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function getTaskById(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    include: {
      application: {
        include: { company: true },
      },
    },
  });

  if (!task) throw AppError.notFound("Task not found");

  return task;
}

export async function updateTask(userId: string, taskId: string, input: UpdateTaskInput) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });

  if (!task) throw AppError.notFound("Task not found");

  const isCompleting = input.status === "COMPLETED" && task.status !== "COMPLETED";

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      title: input.title,
      description: input.description !== undefined ? input.description || null : undefined,
      dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
      priority: input.priority,
      status: input.status,
      completedAt: isCompleting ? new Date() : input.status && input.status !== "COMPLETED" ? null : undefined,
    },
  });

  if (isCompleting) {
    await logActivity({
      userId,
      applicationId: task.applicationId || undefined,
      action: "TASK_COMPLETED",
      entityType: "Task",
      entityId: task.id,
      metadata: { title: task.title },
    });
  }

  return updated;
}

export async function completeTask(userId: string, taskId: string) {
  return updateTask(userId, taskId, { status: "COMPLETED" });
}

export async function deleteTask(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
  });

  if (!task) throw AppError.notFound("Task not found");

  await prisma.task.delete({
    where: { id: taskId },
  });

  return { message: "Task deleted successfully" };
}
