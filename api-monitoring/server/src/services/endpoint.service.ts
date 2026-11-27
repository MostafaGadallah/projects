import { MonitoredEndpoint } from '@prisma/client';
import { endpointRepository, EndpointRepository } from '../repositories/endpoint.repository';
import { CreateEndpointInput, UpdateEndpointInput } from '../validators/endpoint.validator';
import { NotFoundError } from '../utils/errors';

export class EndpointService {
  constructor(private repository: EndpointRepository = endpointRepository) {}

  async createEndpoint(data: CreateEndpointInput): Promise<MonitoredEndpoint> {
    return this.repository.create(data);
  }

  async getAllEndpoints(): Promise<MonitoredEndpoint[]> {
    return this.repository.findAll();
  }

  async getEndpointById(id: string): Promise<MonitoredEndpoint> {
    const endpoint = await this.repository.findById(id);
    if (!endpoint) {
      throw new NotFoundError(`Monitored endpoint with ID '${id}' not found`);
    }
    return endpoint;
  }

  async updateEndpoint(id: string, data: UpdateEndpointInput): Promise<MonitoredEndpoint> {
    await this.getEndpointById(id); // Throws 404 if endpoint does not exist
    return this.repository.update(id, data);
  }

  async deleteEndpoint(id: string): Promise<MonitoredEndpoint> {
    await this.getEndpointById(id); // Throws 404 if endpoint does not exist
    return this.repository.delete(id);
  }

  async getEndpointChecks(
    endpointId: string,
    page: number = 1,
    limit: number = 20
  ) {
    await this.getEndpointById(endpointId); // Throws 404 if endpoint does not exist
    const skip = (page - 1) * limit;
    const { monitoringRepository } = await import('../repositories/monitoring.repository');
    const [items, total] = await Promise.all([
      monitoringRepository.findChecksByEndpoint(endpointId, { skip, take: limit }),
      monitoringRepository.countChecksByEndpoint(endpointId),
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
}

export const endpointService = new EndpointService();
