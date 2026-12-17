import { MonitoredEndpoint, MonitoringCheck } from '@prisma/client';
import { ALERT_TYPE, toAlertResponse } from '../domain/alert';
import { alertRepository, AlertRepository } from '../repositories/alert.repository';
import { notificationService, NotificationService } from './notification.service';
import { endpointRepository, EndpointRepository } from '../repositories/endpoint.repository';
import { monitoringRepository, MonitoringRepository } from '../repositories/monitoring.repository';
import { NotFoundError } from '../utils/errors';

export class AlertService {
  private lastKnownState: Map<string, boolean> = new Map(); // endpointId -> isSuccess

  constructor(
    private alertRepo: AlertRepository = alertRepository,
    private notifService: NotificationService = notificationService,
    private endpointRepo: EndpointRepository = endpointRepository,
    private monitoringRepo: MonitoringRepository = monitoringRepository
  ) {}

  /**
   * The endpoint's state before this check. The map answers for a running
   * process, but it starts empty: after a restart every endpoint looked like it
   * had never been checked, so a failing endpoint sent a fresh failure alert on
   * the first poll and an endpoint that came back up sent nothing at all. The
   * stored previous check fills that gap.
   */
  private async stateBefore(
    endpointId: string,
    checkId: string
  ): Promise<boolean | undefined> {
    const known = this.lastKnownState.get(endpointId);
    if (known !== undefined) return known;

    const previous = await this.monitoringRepo.findPreviousCheck(endpointId, checkId);
    return previous ? previous.isSuccess : undefined;
  }

  async processCheckTransition(
    endpoint: MonitoredEndpoint,
    newCheck: MonitoringCheck
  ): Promise<void> {
    const previousSuccess = await this.stateBefore(endpoint.id, newCheck.id);
    this.lastKnownState.set(endpoint.id, newCheck.isSuccess);

    // If this is the first check observed, do not fire transition alert unless failed on first check
    if (previousSuccess === undefined) {
      if (!newCheck.isSuccess) {
        const message = `Endpoint '${endpoint.name}' failed check: ${
          newCheck.errorMessage || `HTTP ${newCheck.statusCode}`
        }`;
        const alert = await this.alertRepo.createAlert({
          endpointId: endpoint.id,
          type: ALERT_TYPE.FAILURE,
          message,
          metadata: {
            statusCode: newCheck.statusCode,
            responseTime: newCheck.responseTime,
            errorMessage: newCheck.errorMessage,
          },
        });
        await this.notifService.notifyFailure(endpoint, newCheck, alert);
      }
      return;
    }

    // Detect HEALTHY -> FAILED transition
    if (previousSuccess === true && newCheck.isSuccess === false) {
      const message = `Endpoint '${endpoint.name}' went DOWN: ${
        newCheck.errorMessage || `HTTP ${newCheck.statusCode}`
      }`;
      const alert = await this.alertRepo.createAlert({
        endpointId: endpoint.id,
        type: ALERT_TYPE.FAILURE,
        message,
        metadata: {
          statusCode: newCheck.statusCode,
          responseTime: newCheck.responseTime,
          errorMessage: newCheck.errorMessage,
        },
      });
      await this.notifService.notifyFailure(endpoint, newCheck, alert);
    }

    // Detect FAILED -> RECOVERED transition
    if (previousSuccess === false && newCheck.isSuccess === true) {
      const message = `Endpoint '${endpoint.name}' has RECOVERED and is back ONLINE (HTTP ${newCheck.statusCode})`;
      const alert = await this.alertRepo.createAlert({
        endpointId: endpoint.id,
        type: ALERT_TYPE.RECOVERY,
        message,
        metadata: {
          statusCode: newCheck.statusCode,
          responseTime: newCheck.responseTime,
        },
      });
      await this.notifService.notifyRecovery(endpoint, newCheck, alert);
    }
  }

  async getAlerts(page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.alertRepo.findAlerts(skip, limit),
      this.alertRepo.countAlerts(),
    ]);

    const totalPages = Math.ceil(total / limit) || 0;

    return {
      items: items.map(toAlertResponse),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getEndpointAlerts(endpointId: string, page = 1, limit = 20) {
    const endpoint = await this.endpointRepo.findById(endpointId);
    if (!endpoint) {
      throw new NotFoundError(`Monitored endpoint with ID '${endpointId}' not found`);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.alertRepo.findAlertsByEndpoint(endpointId, skip, limit),
      this.alertRepo.countAlertsByEndpoint(endpointId),
    ]);

    const totalPages = Math.ceil(total / limit) || 0;

    return {
      items: items.map(toAlertResponse),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }
}

export const alertService = new AlertService();
