import { prisma } from '../db/prisma';

export class RateLimitPolicyRepository {
  async findByProjectId(projectId: string) {
    return prisma.rateLimitPolicy.findUnique({
      where: { projectId },
    });
  }

  async upsert(projectId: string, data: { requestsPerWindow: number; windowSeconds: number; enabled?: boolean }) {
    return prisma.rateLimitPolicy.upsert({
      where: { projectId },
      update: {
        requestsPerWindow: data.requestsPerWindow,
        windowSeconds: data.windowSeconds,
        enabled: data.enabled !== undefined ? data.enabled : true,
      },
      create: {
        projectId,
        requestsPerWindow: data.requestsPerWindow,
        windowSeconds: data.windowSeconds,
        enabled: data.enabled !== undefined ? data.enabled : true,
      },
    });
  }
}
