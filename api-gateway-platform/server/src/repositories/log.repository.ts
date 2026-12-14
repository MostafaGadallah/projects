import { prisma } from '../db/prisma';

export interface LogFilterParams {
  projectId: string;
  from?: Date;
  to?: Date;
  status?: number;
  method?: string;
  apiKeyId?: string;
  skip?: number;
  take?: number;
}

export class LogRepository {
  /** Recent requests across every project, for the admin portal. */
  async findRecentLogs(params: { skip: number; take: number; projectId?: string; status?: number }) {
    const where: any = {};
    if (params.projectId) where.projectId = params.projectId;
    if (params.status !== undefined) where.statusCode = params.status;

    const [total, logs] = await Promise.all([
      prisma.apiRequestLog.count({ where }),
      prisma.apiRequestLog.findMany({
        where,
        orderBy: { requestTimestamp: 'desc' },
        skip: params.skip,
        take: params.take,
        include: { project: { select: { id: true, name: true } } },
      }),
    ]);

    return { total, logs };
  }

  async createLog(data: {
    requestId: string;
    projectId: string;
    apiKeyId?: string;
    method: string;
    path: string;
    statusCode: number;
    responseTimeMs: number;
    userAgent?: string;
    ipAddress?: string;
    errorCode?: string;
  }) {
    return prisma.apiRequestLog.create({
      data: {
        requestId: data.requestId,
        projectId: data.projectId,
        apiKeyId: data.apiKeyId,
        method: data.method,
        path: data.path,
        statusCode: data.statusCode,
        responseTimeMs: data.responseTimeMs,
        userAgent: data.userAgent,
        ipAddress: data.ipAddress,
        errorCode: data.errorCode,
      },
    });
  }

  async findLogs(params: LogFilterParams) {
    const whereClause: any = {
      projectId: params.projectId,
    };

    if (params.from || params.to) {
      whereClause.requestTimestamp = {};
      if (params.from) whereClause.requestTimestamp.gte = params.from;
      if (params.to) whereClause.requestTimestamp.lte = params.to;
    }

    if (params.status) whereClause.statusCode = params.status;
    if (params.method) whereClause.method = params.method.toUpperCase();
    if (params.apiKeyId) whereClause.apiKeyId = params.apiKeyId;

    const skip = params.skip || 0;
    const take = Math.min(params.take || 50, 100);

    const [total, logs] = await Promise.all([
      prisma.apiRequestLog.count({ where: whereClause }),
      prisma.apiRequestLog.findMany({
        where: whereClause,
        orderBy: { requestTimestamp: 'desc' },
        skip,
        take,
        include: {
          apiKey: {
            select: {
              id: true,
              name: true,
              keyPrefix: true,
            },
          },
        },
      }),
    ]);

    return { total, logs, page: Math.floor(skip / take) + 1, limit: take };
  }

  async getProjectAnalytics(projectId: string, from?: Date, to?: Date) {
    const whereClause: any = { projectId };
    if (from || to) {
      whereClause.requestTimestamp = {};
      if (from) whereClause.requestTimestamp.gte = from;
      if (to) whereClause.requestTimestamp.lte = to;
    }

    const logs = await prisma.apiRequestLog.findMany({
      where: whereClause,
      select: {
        statusCode: true,
        responseTimeMs: true,
        method: true,
        path: true,
        apiKeyId: true,
        errorCode: true,
        requestTimestamp: true,
      },
    });

    const totalRequests = logs.length;
    let successfulRequests = 0;
    let failedRequests = 0;
    let rateLimitedRequests = 0;
    let totalLatency = 0;

    const methodBreakdown: Record<string, number> = {};
    const statusBreakdown: Record<number, number> = {};
    const endpointBreakdown: Record<string, number> = {};

    for (const log of logs) {
      totalLatency += log.responseTimeMs;

      if (log.statusCode >= 200 && log.statusCode < 400) {
        successfulRequests++;
      } else {
        failedRequests++;
        if (log.statusCode === 429) {
          rateLimitedRequests++;
        }
      }

      methodBreakdown[log.method] = (methodBreakdown[log.method] || 0) + 1;
      statusBreakdown[log.statusCode] = (statusBreakdown[log.statusCode] || 0) + 1;
      endpointBreakdown[log.path] = (endpointBreakdown[log.path] || 0) + 1;
    }

    const averageLatencyMs = totalRequests > 0 ? Math.round(totalLatency / totalRequests) : 0;
    const successRate = totalRequests > 0 ? Number(((successfulRequests / totalRequests) * 100).toFixed(2)) : 100;

    return {
      totalRequests,
      successfulRequests,
      failedRequests,
      rateLimitedRequests,
      averageLatencyMs,
      successRate,
      methodBreakdown,
      statusBreakdown,
      endpointBreakdown,
    };
  }

  async getAdminAnalytics() {
    const [totalRequests, rateLimitedRequests, logs] = await Promise.all([
      prisma.apiRequestLog.count(),
      prisma.apiRequestLog.count({ where: { statusCode: 429 } }),
      prisma.apiRequestLog.findMany({
        take: 1000,
        orderBy: { requestTimestamp: 'desc' },
        select: {
          statusCode: true,
          responseTimeMs: true,
        },
      }),
    ]);

    let successfulRequests = 0;
    let errorRequests = 0;
    let totalLatency = 0;

    for (const log of logs) {
      totalLatency += log.responseTimeMs;
      if (log.statusCode >= 200 && log.statusCode < 400) {
        successfulRequests++;
      } else {
        errorRequests++;
      }
    }

    const averageLatencyMs = logs.length > 0 ? Math.round(totalLatency / logs.length) : 0;

    return {
      totalRequests,
      successfulRequests,
      errorRequests,
      rateLimitedRequests,
      averageLatencyMs,
    };
  }
}
