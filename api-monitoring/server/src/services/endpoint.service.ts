import { MonitoredEndpoint } from '@prisma/client';
import { endpointRepository, EndpointRepository } from '../repositories/endpoint.repository';
import { CreateEndpointInput, UpdateEndpointInput } from '../validators/endpoint.validator';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors';
import { assertPublicHost, HostGuardOptions } from '../utils/ssrfValidator';

export type HostGuard = (url: string) => Promise<{ isValid: boolean; error?: string }>;

const guardHost: HostGuard = (url: string) => assertPublicHost(url, {} as HostGuardOptions);

export class EndpointService {
  constructor(
    private repository: EndpointRepository = endpointRepository,
    private hostGuard: HostGuard = guardHost
  ) {}

  /**
   * The create-time guard reads the address in the URL. It cannot see what a
   * name resolves to, so a hostname on a public domain that answers 127.0.0.1
   * or 169.254.169.254 was accepted and then monitored. The name is resolved
   * here and a private answer is refused like a private literal.
   */
  private async refusePrivateHost(url: string): Promise<void> {
    const verdict = await this.hostGuard(url);
    if (!verdict.isValid) {
      throw new ValidationError(
        'Invalid URL or target hostname is disallowed for security (SSRF protection)',
        [{ field: 'url', message: verdict.error ?? 'The target host is not public' }]
      );
    }
  }

  async createEndpoint(data: CreateEndpointInput): Promise<MonitoredEndpoint> {
    await this.refusePrivateHost(data.url);

    // Two monitors on the same URL double every check and every alert.
    const existing = await this.repository.findByUrl(data.url);
    if (existing) {
      throw new ConflictError(`An endpoint for '${data.url}' is already being monitored`);
    }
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
    if (data.url) {
      await this.refusePrivateHost(data.url);
      const existing = await this.repository.findByUrl(data.url);
      if (existing && existing.id !== id) {
        throw new ConflictError(`An endpoint for '${data.url}' is already being monitored`);
      }
    }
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
