import { MonitoringCheck, Prisma } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateCheckInput {
  endpointId: string;
  responseTime: number;
  statusCode?: number | null;
  isSuccess: boolean;
  errorMessage?: string | null;
}

export interface PaginationParams {
  skip: number;
  take: number;
}

export class MonitoringRepository {
  async createCheck(data: CreateCheckInput): Promise<MonitoringCheck> {
    return prisma.monitoringCheck.create({
      data: {
        endpointId: data.endpointId,
        responseTime: data.responseTime,
        statusCode: data.statusCode ?? null,
        isSuccess: data.isSuccess,
        errorMessage: data.errorMessage ?? null,
      },
    });
  }

  async findChecksByEndpoint(
    endpointId: string,
    { skip, take }: PaginationParams
  ): Promise<MonitoringCheck[]> {
    return prisma.monitoringCheck.findMany({
      where: { endpointId },
      orderBy: { checkedAt: 'desc' },
      skip,
      take,
    });
  }

  /**
   * The check that came just before this one, so a status transition can be
   * decided from what is stored rather than only from memory.
   */
  async findPreviousCheck(endpointId: string, excludeCheckId: string): Promise<MonitoringCheck | null> {
    return prisma.monitoringCheck.findFirst({
      where: { endpointId, id: { not: excludeCheckId } },
      orderBy: [{ checkedAt: 'desc' }, { id: 'desc' }],
    });
  }

  /** When this endpoint was last checked, for a worker that has just started. */
  async findLatestCheckTime(endpointId: string): Promise<Date | null> {
    const latest = await prisma.monitoringCheck.findFirst({
      where: { endpointId },
      orderBy: [{ checkedAt: 'desc' }, { id: 'desc' }],
      select: { checkedAt: true },
    });
    return latest ? latest.checkedAt : null;
  }

  async countChecksByEndpoint(endpointId: string): Promise<number> {
    return prisma.monitoringCheck.count({
      where: { endpointId },
    });
  }
}

export const monitoringRepository = new MonitoringRepository();
