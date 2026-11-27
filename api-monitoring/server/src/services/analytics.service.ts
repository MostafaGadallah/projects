import { analyticsRepository, AnalyticsRepository } from '../repositories/analytics.repository';
import { endpointRepository, EndpointRepository } from '../repositories/endpoint.repository';
import { NotFoundError } from '../utils/errors';

export type EndpointStatusType = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';

export class AnalyticsService {
  constructor(
    private analyticsRepo: AnalyticsRepository = analyticsRepository,
    private endpointRepo: EndpointRepository = endpointRepository
  ) {}

  private calculateStartDate(range: string): Date | undefined {
    const now = new Date();
    switch (range) {
      case '24h':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      case 'all':
      default:
        return undefined;
    }
  }

  async getEndpointStatus(endpointId: string) {
    const endpoint = await this.endpointRepo.findById(endpointId);
    if (!endpoint) {
      throw new NotFoundError(`Monitored endpoint with ID '${endpointId}' not found`);
    }

    const latestCheck = await this.analyticsRepo.getLatestCheck(endpointId);

    let status: EndpointStatusType = 'UNKNOWN';
    if (latestCheck) {
      status = latestCheck.isSuccess ? 'ONLINE' : 'OFFLINE';
    }

    return {
      endpointId: endpoint.id,
      name: endpoint.name,
      url: endpoint.url,
      isActive: endpoint.isActive,
      status,
      latestCheck: latestCheck
        ? {
            id: latestCheck.id,
            checkedAt: latestCheck.checkedAt,
            responseTime: latestCheck.responseTime,
            statusCode: latestCheck.statusCode,
            isSuccess: latestCheck.isSuccess,
            errorMessage: latestCheck.errorMessage,
          }
        : null,
    };
  }

  async getEndpointStats(endpointId: string, range: string = '24h') {
    const endpoint = await this.endpointRepo.findById(endpointId);
    if (!endpoint) {
      throw new NotFoundError(`Monitored endpoint with ID '${endpointId}' not found`);
    }

    const startDate = this.calculateStartDate(range);
    const rawStats = await this.analyticsRepo.getEndpointRawStats(endpointId, startDate);
    const latestCheck = await this.analyticsRepo.getLatestCheck(endpointId);

    let status: EndpointStatusType = 'UNKNOWN';
    if (latestCheck) {
      status = latestCheck.isSuccess ? 'ONLINE' : 'OFFLINE';
    }

    const uptimePercentage =
      rawStats.totalChecks > 0
        ? Number(((rawStats.successfulChecks / rawStats.totalChecks) * 100).toFixed(2))
        : 0;

    return {
      endpoint: {
        id: endpoint.id,
        name: endpoint.name,
        url: endpoint.url,
        interval: endpoint.interval,
        isActive: endpoint.isActive,
      },
      range,
      status,
      metrics: {
        totalChecks: rawStats.totalChecks,
        successfulChecks: rawStats.successfulChecks,
        failedChecks: rawStats.failedChecks,
        uptimePercentage,
        averageResponseTime: rawStats.avgResponseTime,
        minimumResponseTime: rawStats.minResponseTime,
        maximumResponseTime: rawStats.maxResponseTime,
        latestResponseTime: latestCheck ? latestCheck.responseTime : null,
        latestStatusCode: latestCheck ? latestCheck.statusCode : null,
        latestCheckTime: latestCheck ? latestCheck.checkedAt : null,
        latestErrorMessage: latestCheck ? latestCheck.errorMessage : null,
      },
    };
  }

  async getEndpointFailures(endpointId: string, page = 1, limit = 20) {
    const endpoint = await this.endpointRepo.findById(endpointId);
    if (!endpoint) {
      throw new NotFoundError(`Monitored endpoint with ID '${endpointId}' not found`);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.analyticsRepo.getRecentFailures(endpointId, skip, limit),
      this.analyticsRepo.countRecentFailures(endpointId),
    ]);

    const totalPages = Math.ceil(total / limit) || 0;

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getGlobalOverview() {
    return this.analyticsRepo.getGlobalOverview();
  }
}

export const analyticsService = new AnalyticsService();
