import { MonitoredEndpoint } from '@prisma/client';
import { prisma } from '../config/database';
import { CreateEndpointInput, UpdateEndpointInput } from '../validators/endpoint.validator';

export class EndpointRepository {
  async create(data: CreateEndpointInput): Promise<MonitoredEndpoint> {
    return prisma.monitoredEndpoint.create({
      data,
    });
  }

  async findAll(): Promise<MonitoredEndpoint[]> {
    return prisma.monitoredEndpoint.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUrl(url: string): Promise<MonitoredEndpoint | null> {
    return prisma.monitoredEndpoint.findFirst({
      where: { url },
    });
  }

  async findById(id: string): Promise<MonitoredEndpoint | null> {
    return prisma.monitoredEndpoint.findUnique({
      where: { id },
    });
  }

  async update(id: string, data: UpdateEndpointInput): Promise<MonitoredEndpoint> {
    return prisma.monitoredEndpoint.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<MonitoredEndpoint> {
    return prisma.monitoredEndpoint.delete({
      where: { id },
    });
  }
}

export const endpointRepository = new EndpointRepository();
