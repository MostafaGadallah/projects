import { AlertEvent } from '@prisma/client';
import { prisma } from '../config/database';
import { AlertMetadata, AlertType, serializeMetadata } from '../domain/alert';

export interface CreateAlertInput {
  endpointId: string;
  type: AlertType;
  message: string;
  metadata?: AlertMetadata;
}

export class AlertRepository {
  async createAlert(data: CreateAlertInput): Promise<AlertEvent> {
    return prisma.alertEvent.create({
      data: {
        endpointId: data.endpointId,
        type: data.type,
        message: data.message,
        metadata: serializeMetadata(data.metadata),
      },
    });
  }

  async findAlerts(
    skip: number = 0,
    take: number = 20
  ): Promise<(AlertEvent & { endpoint: { name: string; url: string } })[]> {
    return prisma.alertEvent.findMany({
      include: {
        endpoint: {
          select: { name: true, url: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  async findAlertsByEndpoint(
    endpointId: string,
    skip: number = 0,
    take: number = 20
  ): Promise<AlertEvent[]> {
    return prisma.alertEvent.findMany({
      where: { endpointId },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  async countAlerts(): Promise<number> {
    return prisma.alertEvent.count();
  }

  async countAlertsByEndpoint(endpointId: string): Promise<number> {
    return prisma.alertEvent.count({
      where: { endpointId },
    });
  }
}

export const alertRepository = new AlertRepository();
