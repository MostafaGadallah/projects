import { prisma } from '../config/database';

export interface HealthStatus {
  status: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
  uptime: number;
}

export class HealthService {
  public async getHealthStatus(): Promise<HealthStatus> {
    let dbStatus: 'connected' | 'disconnected' = 'disconnected';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'disconnected';
    }

    return {
      status: 'OK',
      database: dbStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}

export const healthService = new HealthService();
