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

  async countChecksByEndpoint(endpointId: string): Promise<number> {
    return prisma.monitoringCheck.count({
      where: { endpointId },
    });
  }
}

export const monitoringRepository = new MonitoringRepository();
