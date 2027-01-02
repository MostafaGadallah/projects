import { endpointRepository, EndpointRepository } from '../repositories/endpoint.repository';
import { monitoringService, MonitoringService } from '../services/monitoring.service';
import { monitoringRepository, MonitoringRepository } from '../repositories/monitoring.repository';

export class MonitoringWorker {
  private isRunning: boolean = false;
  private timer: NodeJS.Timeout | null = null;
  private activeLocks: Set<string> = new Set();
  private lastCheckTimes: Map<string, number> = new Map();
  private readonly tickIntervalMs: number = 5000; // Poll worker loop every 5 seconds

  constructor(
    private epRepository: EndpointRepository = endpointRepository,
    private monService: MonitoringService = monitoringService,
    private monRepository: MonitoringRepository = monitoringRepository
  ) {}

  /**
   * When this endpoint was last checked. The map answers for a running process
   * and starts empty, so after a restart every endpoint looked due and a
   * deploy fired a fresh check on all of them at once - an endpoint on a
   * one-hour interval was checked the moment the process came up. The stored
   * check fills the gap; the normal interval decides from there.
   */
  private async lastCheckedAt(endpointId: string): Promise<number | undefined> {
    const known = this.lastCheckTimes.get(endpointId);
    if (known !== undefined) return known;

    const stored = await this.monRepository.findLatestCheckTime(endpointId);
    if (!stored) return undefined;

    const timestamp = stored.getTime();
    this.lastCheckTimes.set(endpointId, timestamp);
    return timestamp;
  }

  public start(): void {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    console.log('🔄 Monitoring worker started.');

    // Execute first tick immediately on startup
    this.tick().catch((err) => {
      console.error('Error during monitoring worker tick:', err);
    });

    this.timer = setInterval(() => {
      this.tick().catch((err) => {
        console.error('Error during monitoring worker tick:', err);
      });
    }, this.tickIntervalMs);
  }

  public stop(): void {
    if (!this.isRunning) {
      return;
    }
    this.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('⏹️ Monitoring worker stopped.');
  }

  public async tick(): Promise<void> {
    try {
      const allEndpoints = await this.epRepository.findAll();
      const activeEndpoints = allEndpoints.filter((ep) => ep.isActive);

      const now = Date.now();

      for (const endpoint of activeEndpoints) {
        // Prevent overlapping check if this endpoint is currently in-flight
        if (this.activeLocks.has(endpoint.id)) {
          continue;
        }

        const lastChecked = await this.lastCheckedAt(endpoint.id);
        const intervalMs = endpoint.interval * 1000;

        // Perform initial check immediately if never checked, or if interval has elapsed
        if (lastChecked === undefined || now - lastChecked >= intervalMs) {
          this.runEndpointCheck(endpoint, now).catch((err) => {
            console.error(`Unexpected error running check for ${endpoint.name}:`, err);
          });
        }
      }
    } catch (error) {
      console.error('Error in monitoring worker loop:', error);
    }
  }

  private async runEndpointCheck(
    endpoint: import('@prisma/client').MonitoredEndpoint,
    timestamp: number
  ): Promise<void> {
    this.activeLocks.add(endpoint.id);
    this.lastCheckTimes.set(endpoint.id, timestamp);

    try {
      console.log(`🔍 Checking endpoint: ${endpoint.name} (${endpoint.url})`);
      const check = await this.monService.checkEndpoint(endpoint);

      if (check.isSuccess) {
        console.log(
          `✅ Endpoint succeeded: ${endpoint.name} — Status ${check.statusCode} — ${check.responseTime}ms`
        );
      } else {
        console.warn(
          `❌ Endpoint failed: ${endpoint.name} — ${
            check.errorMessage || `Status ${check.statusCode}`
          } — ${check.responseTime}ms`
        );
      }
    } catch (error) {
      console.error(`❌ Endpoint check error for ${endpoint.name}:`, error);
    } finally {
      this.activeLocks.delete(endpoint.id);
    }
  }
}

export const monitoringWorker = new MonitoringWorker();
