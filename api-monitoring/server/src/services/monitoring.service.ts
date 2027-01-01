import axios, { AxiosError } from 'axios';
import { MonitoredEndpoint, MonitoringCheck } from '@prisma/client';
import { monitoringRepository, MonitoringRepository } from '../repositories/monitoring.repository';
import { alertService, AlertService } from './alert.service';
import { env } from '../config/env';
import { validateUrlSsrf } from '../utils/ssrfValidator';

export class MonitoringService {
  constructor(
    private repository: MonitoringRepository = monitoringRepository,
    private alertSvc: AlertService = alertService
  ) {}

  private async executeHttpRequest(url: string) {
    return axios.get(url, {
      timeout: env.MONITOR_REQUEST_TIMEOUT_MS,
      validateStatus: () => true,
      // A redirect is a request to a host the create-time guard never saw: a
      // public URL that answers 302 to 169.254.169.254 was followed there and
      // reported healthy, which is the SSRF hole the guard exists to close.
      beforeRedirect: (options: Record<string, unknown>) => {
        const protocol = String(options.protocol ?? 'http:');
        const hostname = String(options.hostname ?? '');
        const port = options.port ? `:${String(options.port)}` : '';
        const target = `${protocol}//${hostname}${port}/`;
        const verdict = validateUrlSsrf(target, process.env.ALLOW_PRIVATE_IPS === 'true');
        if (!verdict.isValid) {
          throw new Error(`Refused to follow a redirect to ${hostname}: ${verdict.error}`);
        }
      },
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; API-Monitoring-Platform/1.0)',
        Accept: '*/*',
      },
    });
  }

  async checkEndpoint(endpoint: MonitoredEndpoint): Promise<MonitoringCheck> {
    let statusCode: number | null = null;
    let isSuccess = false;
    let errorMessage: string | null = null;
    let attempts = 0;
    const maxAttempts = 1 + env.MONITOR_RETRY_COUNT;

    // The recorded latency is the time the request took, not the time the whole
    // retry sequence took: the backoff sleep between attempts is not latency, and
    // counting it made every failed check look hundreds of milliseconds slower
    // than it was and dragged the dashboard averages with it.
    let responseTime = 0;

    while (attempts < maxAttempts) {
      attempts++;
      const attemptStart = performance.now();
      try {
        const response = await this.executeHttpRequest(endpoint.url);
        // A healthy check used to leave this at 0: the success branch breaks out
        // of the loop before the measurement below, so every endpoint that was
        // up reported a latency of 0ms and the averages were built on it.
        responseTime = Math.round(performance.now() - attemptStart);
        statusCode = response.status;
        isSuccess = statusCode >= 200 && statusCode < 400;

        if (isSuccess) {
          errorMessage = null;
          break; // Stop retrying on success
        } else {
          errorMessage = `HTTP ${statusCode} response`;
          // If 4xx or 5xx response returned from server, retrying immediately is unlikely to help, but we respect retry loop if attempts remain
        }
      } catch (error) {
        isSuccess = false;
        responseTime = Math.round(performance.now() - attemptStart);
        if (axios.isAxiosError(error)) {
          const axiosErr = error as AxiosError;
          if (axiosErr.code === 'ECONNABORTED' || axiosErr.message.includes('timeout')) {
            errorMessage = 'Request timed out';
          } else if (axiosErr.code === 'ENOTFOUND') {
            errorMessage = 'DNS lookup failed';
          } else if (axiosErr.code === 'ECONNREFUSED') {
            errorMessage = 'Connection refused';
          } else {
            errorMessage = axiosErr.message || 'Network error';
          }
        } else if (error instanceof Error) {
          errorMessage = error.message;
        } else {
          errorMessage = 'An unexpected error occurred';
        }
      }

      // If attempt failed and retries remain, wait 500ms before retry
      if (!isSuccess && attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    if (errorMessage && errorMessage.length > 255) {
      errorMessage = errorMessage.substring(0, 255);
    }

    const check = await this.repository.createCheck({
      endpointId: endpoint.id,
      responseTime,
      statusCode: isSuccess || statusCode !== null ? statusCode : null,
      isSuccess,
      errorMessage: isSuccess ? null : errorMessage,
    });

    // Process status transition & trigger alert events if HEALTHY <-> FAILED
    await this.alertSvc.processCheckTransition(endpoint, check).catch((err) => {
      console.error(`Error processing alert transition for ${endpoint.name}:`, err);
    });

    return check;
  }
}

export const monitoringService = new MonitoringService();
