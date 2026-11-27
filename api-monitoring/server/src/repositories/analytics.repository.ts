import { MonitoringCheck, Prisma } from '@prisma/client';
import { prisma } from '../config/database';

export interface RawEndpointStats {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  avgResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
}

export class AnalyticsRepository {
  async getEndpointRawStats(
    endpointId: string,
    startDate?: Date
  ): Promise<RawEndpointStats> {
    const where: Prisma.MonitoringCheckWhereInput = {
      endpointId,
      ...(startDate ? { checkedAt: { gte: startDate } } : {}),
    };

    const [aggregate, counts] = await Promise.all([
      prisma.monitoringCheck.aggregate({
        where,
        _avg: { responseTime: true },
        _min: { responseTime: true },
        _max: { responseTime: true },
      }),
      prisma.monitoringCheck.groupBy({
        by: ['isSuccess'],
        where,
        _count: { _all: true },
      }),
    ]);

    let successfulChecks = 0;
    let failedChecks = 0;

    for (const group of counts) {
      if (group.isSuccess) {
        successfulChecks += group._count._all;
      } else {
        failedChecks += group._count._all;
      }
    }

    const totalChecks = successfulChecks + failedChecks;

    return {
      totalChecks,
      successfulChecks,
      failedChecks,
      avgResponseTime: Math.round(aggregate._avg.responseTime || 0),
      minResponseTime: aggregate._min.responseTime || 0,
      maxResponseTime: aggregate._max.responseTime || 0,
    };
  }

  async getLatestCheck(endpointId: string): Promise<MonitoringCheck | null> {
    return prisma.monitoringCheck.findFirst({
      where: { endpointId },
      orderBy: { checkedAt: 'desc' },
    });
  }

  async getRecentFailures(
    endpointId?: string,
    skip: number = 0,
    take: number = 20
  ): Promise<(MonitoringCheck & { endpoint?: { name: string; url: string } })[]> {
    return prisma.monitoringCheck.findMany({
      where: {
        isSuccess: false,
        ...(endpointId ? { endpointId } : {}),
      },
      include: {
        endpoint: {
          select: { name: true, url: true },
        },
      },
      orderBy: { checkedAt: 'desc' },
      skip,
      take,
    });
  }

  async countRecentFailures(endpointId?: string): Promise<number> {
    return prisma.monitoringCheck.count({
      where: {
        isSuccess: false,
        ...(endpointId ? { endpointId } : {}),
      },
    });
  }

  async getGlobalOverview() {
    const [endpoints, aggregate, totalChecksCount, successChecksCount] = await Promise.all([
      prisma.monitoredEndpoint.findMany({
        include: {
          checks: {
            take: 1,
            orderBy: { checkedAt: 'desc' },
          },
        },
      }),
      prisma.monitoringCheck.aggregate({
        _avg: { responseTime: true },
      }),
      prisma.monitoringCheck.count(),
      prisma.monitoringCheck.count({ where: { isSuccess: true } }),
    ]);

    const totalEndpoints = endpoints.length;
    const activeEndpoints = endpoints.filter((e: { isActive: boolean }) => e.isActive).length;

    let onlineEndpoints = 0;
    let offlineEndpoints = 0;
    let unknownEndpoints = 0;

    for (const ep of endpoints) {
      const latestCheck = ep.checks[0];
      if (!latestCheck) {
        unknownEndpoints++;
      } else if (latestCheck.isSuccess) {
        onlineEndpoints++;
      } else {
        offlineEndpoints++;
      }
    }

    const failedChecksCount = totalChecksCount - successChecksCount;
    const averageResponseTime = Math.round(aggregate._avg.responseTime || 0);
    const averageUptime =
      totalChecksCount > 0
        ? Number(((successChecksCount / totalChecksCount) * 100).toFixed(2))
        : 0;

    const recentFailures = await this.getRecentFailures(undefined, 0, 5);

    return {
      totalEndpoints,
      activeEndpoints,
      onlineEndpoints,
      offlineEndpoints,
      unknownEndpoints,
      averageResponseTime,
      averageUptime,
      totalChecks: totalChecksCount,
      successfulChecks: successChecksCount,
      failedChecks: failedChecksCount,
      recentFailures,
    };
  }
}

export const analyticsRepository = new AnalyticsRepository();
