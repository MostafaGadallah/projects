import { prisma } from "../config/prisma";
import { AppError } from "../utils/appError";
import { parsePaginationParams, buildPaginatedResult, buildOrderBy } from "../utils/pagination";
import { CreateInterviewInput, UpdateInterviewInput } from "../validators/workflow.validator";
import { logActivity } from "./activity.service";

export async function createInterview(userId: string, input: CreateInterviewInput) {
  const application = await prisma.jobApplication.findFirst({
    where: { id: input.applicationId, userId },
    include: { company: true },
  });

  if (!application) {
    throw AppError.notFound("Job application not found or access denied");
  }

  const interview = await prisma.interview.create({
    data: {
      applicationId: input.applicationId,
      type: input.type || "VIDEO",
      scheduledAt: new Date(input.scheduledAt),
      duration: input.duration || null,
      location: input.location || null,
      meetingUrl: input.meetingUrl || null,
      notesText: input.notesText || null,
      status: input.status || "SCHEDULED",
    },
    include: {
      application: {
        include: { company: true },
      },
    },
  });

  await logActivity({
    userId,
    applicationId: application.id,
    action: "INTERVIEW_CREATED",
    entityType: "Interview",
    entityId: interview.id,
    metadata: {
      type: interview.type,
      scheduledAt: interview.scheduledAt,
      companyName: application.company.name,
      positionTitle: application.positionTitle,
    },
  });

  return interview;
}

export async function getInterviews(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["scheduledAt", "createdAt"]);

  const where: any = {
    application: { userId },
  };

  if (query.applicationId) {
    where.applicationId = query.applicationId as string;
  }

  if (query.status) {
    where.status = query.status as any;
  }

  const [data, total] = await Promise.all([
    prisma.interview.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy: buildOrderBy(params, { scheduledAt: "asc" }),
      include: {
        application: {
          include: { company: true },
        },
      },
    }),
    prisma.interview.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}

export async function getInterviewById(userId: string, interviewId: string) {
  const interview = await prisma.interview.findFirst({
    where: { id: interviewId, application: { userId } },
    include: {
      application: {
        include: { company: true },
      },
      notes: true,
    },
  });

  if (!interview) {
    throw AppError.notFound("Interview not found");
  }

  return interview;
}

export async function updateInterview(userId: string, interviewId: string, input: UpdateInterviewInput) {
  const interview = await prisma.interview.findFirst({
    where: { id: interviewId, application: { userId } },
    include: { application: true },
  });

  if (!interview) {
    throw AppError.notFound("Interview not found");
  }

  const updated = await prisma.interview.update({
    where: { id: interviewId },
    data: {
      type: input.type,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
      duration: input.duration !== undefined ? input.duration : undefined,
      location: input.location !== undefined ? input.location || null : undefined,
      meetingUrl: input.meetingUrl !== undefined ? input.meetingUrl || null : undefined,
      notesText: input.notesText !== undefined ? input.notesText || null : undefined,
      status: input.status,
    },
    include: {
      application: {
        include: { company: true },
      },
    },
  });

  await logActivity({
    userId,
    applicationId: interview.applicationId,
    action: "INTERVIEW_UPDATED",
    entityType: "Interview",
    entityId: interview.id,
    metadata: { status: updated.status, scheduledAt: updated.scheduledAt },
  });

  return updated;
}

export async function deleteInterview(userId: string, interviewId: string) {
  const interview = await prisma.interview.findFirst({
    where: { id: interviewId, application: { userId } },
  });

  if (!interview) {
    throw AppError.notFound("Interview not found");
  }

  await prisma.interview.delete({
    where: { id: interviewId },
  });

  return { message: "Interview deleted successfully" };
}
