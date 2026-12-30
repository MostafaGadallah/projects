import { prisma } from "../config/prisma";
import { parsePaginationParams, buildPaginatedResult, buildOrderBy } from "../utils/pagination";
import { ActivityAction } from "@prisma/client";

export interface LogActivityParams {
  userId: string;
  applicationId?: string;
  action: ActivityAction;
  entityType: string;
  entityId: string;
  metadata?: Record<string, any>;
}

export async function logActivity(params: LogActivityParams) {
  return prisma.activityLog.create({
    data: {
      userId: params.userId,
      applicationId: params.applicationId || null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata || undefined,
    },
  });
}

export async function getUserActivities(userId: string, query: Record<string, any>) {
  const params = parsePaginationParams(query, ["createdAt"]);

  const where: any = { userId };

  if (query.applicationId) {
    where.applicationId = query.applicationId as string;
  }

  if (query.action) {
    where.action = query.action as ActivityAction;
  }

  const [data, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      skip: params.skip,
      take: params.limit,
      orderBy: buildOrderBy(params, { createdAt: "desc" }),
      include: {
        application: {
          select: {
            id: true,
            positionTitle: true,
            company: { select: { name: true } },
          },
        },
      },
    }),
    prisma.activityLog.count({ where }),
  ]);

  return buildPaginatedResult(data, total, params);
}
