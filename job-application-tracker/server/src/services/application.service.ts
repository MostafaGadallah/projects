import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult } from "../utils/pagination";
import { ApplicationStatus } from "@prisma/client";
import { CreateApplicationInput, UpdateApplicationInput, ChangeStatusInput } from "../validators/application.validator";
import { logActivity } from "./activity.service";

/**
 * SAVED means the application has not been sent yet; every other stage means
 * it has, so the date it was sent belongs to it. Creating an application
 * straight at INTERVIEW used to leave appliedAt empty, and the list, the
 * sorting and the analytics all read that column.
 */
function appliedAtFor(status: ApplicationStatus, provided?: string): Date | null {
  if (provided) return new Date(provided);
  return status === "SAVED" ? null : new Date();
}

export async function createApplication(userId: string, input: CreateApplicationInput) {
  const company = await prisma.company.findFirst({
    where: { id: input.companyId, userId },
  });

  if (!company) {
    throw AppError.notFound("Company not found or does not belong to user");
  }

  const appliedAtDate = appliedAtFor((input.status || "SAVED") as ApplicationStatus, input.appliedAt);

  const application = await prisma.jobApplication.create({
    data: {
      userId,
      companyId: input.companyId,
      positionTitle: input.positionTitle,
      jobUrl: input.jobUrl || null,
      status: input.status || "SAVED",
      location: input.location || null,
      employmentType: input.employmentType || null,
      salary: input.salary || null,
      appliedAt: appliedAtDate,
    },
    include: {
      company: true,
    },
  });

  await logActivity({
    userId,
    applicationId: application.id,
    action: "APPLICATION_CREATED",
    entityType: "JobApplication",
    entityId: application.id,
    metadata: {
      positionTitle: application.positionTitle,
      companyName: company.name,
      status: application.status,
    },
  });

  return application;
}

export async function getApplications(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, [
    "createdAt",
    "updatedAt",
    "appliedAt",
    "positionTitle",
    "status",
  ]);

  const where: any = { userId };

  if (query.status && Object.values(ApplicationStatus).includes(query.status as ApplicationStatus)) {
    where.status = query.status as ApplicationStatus;
  }

  if (query.companyId) {
    where.companyId = query.companyId as string;
  }

  if (params.search) {
    where.OR = [
      { positionTitle: { contains: params.search } },
      { location: { contains: params.search } },
      { company: { name: { contains: params.search } } },
    ];
  }

  const orderBy = params.sortBy ? { [params.sortBy]: params.sortOrder } : { createdAt: "desc" as const };

  const [data, total] = await Promise.all([
    prisma.jobApplication.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy,
      include: {
        company: true,
        _count: {
          select: {
            interviews: true,
            tasks: true,
            notes: true,
          },
        },
      },
    }),
    prisma.jobApplication.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function getApplicationById(userId: string, applicationId: string) {
  const application = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
    include: {
      company: true,
      interviews: {
        orderBy: { scheduledAt: "asc" },
      },
      contacts: true,
      notes: {
        orderBy: { createdAt: "desc" },
      },
      tasks: {
        orderBy: { createdAt: "desc" },
      },
      reminders: {
        orderBy: { remindAt: "asc" },
      },
      activityLogs: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!application) {
    throw AppError.notFound("Job application not found");
  }

  return application;
}

export async function updateApplication(
  userId: string,
  applicationId: string,
  input: UpdateApplicationInput
) {
  const application = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });

  if (!application) {
    throw AppError.notFound("Job application not found");
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicationId },
    data: {
      positionTitle: input.positionTitle,
      jobUrl: input.jobUrl !== undefined ? input.jobUrl || null : undefined,
      location: input.location !== undefined ? input.location || null : undefined,
      employmentType: input.employmentType !== undefined ? input.employmentType || null : undefined,
      salary: input.salary !== undefined ? input.salary || null : undefined,
      appliedAt: input.appliedAt ? new Date(input.appliedAt) : undefined,
    },
    include: {
      company: true,
    },
  });

  return updated;
}

export async function changeApplicationStatus(
  userId: string,
  applicationId: string,
  input: ChangeStatusInput
) {
  const application = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
    include: { company: true },
  });

  if (!application) {
    throw AppError.notFound("Job application not found");
  }

  const previousStatus = application.status;
  const newStatus = input.status;

  if (previousStatus === newStatus) {
    return application;
  }

  const dataToUpdate: any = {
    status: newStatus,
  };

  if (newStatus === "SAVED") {
    // Back to the pile of applications not sent yet: the date it was sent no
    // longer describes it.
    dataToUpdate.appliedAt = null;
  } else if (!application.appliedAt) {
    dataToUpdate.appliedAt = new Date();
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicationId },
    data: dataToUpdate,
    include: { company: true },
  });

  await logActivity({
    userId,
    applicationId: application.id,
    action: "STATUS_CHANGED",
    entityType: "JobApplication",
    entityId: application.id,
    metadata: {
      positionTitle: application.positionTitle,
      companyName: application.company.name,
      fromStatus: previousStatus,
      toStatus: newStatus,
    },
  });

  return updated;
}

export async function deleteApplication(userId: string, applicationId: string) {
  const application = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });

  if (!application) {
    throw AppError.notFound("Job application not found");
  }

  await prisma.jobApplication.delete({
    where: { id: applicationId },
  });

  await logActivity({
    userId,
    action: "APPLICATION_DELETED",
    entityType: "JobApplication",
    entityId: applicationId,
    metadata: { positionTitle: application.positionTitle },
  });

  return { message: "Job application deleted successfully" };
}
