import { MonitoredEndpoint, MonitoringCheck, AlertEvent } from '@prisma/client';

export class NotificationService {
  async notifyFailure(
    endpoint: MonitoredEndpoint,
    check: MonitoringCheck,
    alert: AlertEvent
  ): Promise<void> {
    console.warn(
      `🚨 [ALERT FAILURE] Endpoint '${endpoint.name}' (${endpoint.url}) is DOWN!`
    );
    console.warn(
      `   Reason: ${check.errorMessage || `Status Code ${check.statusCode}`}`
    );
    console.warn(`   Event ID: ${alert.id} | Timestamp: ${alert.createdAt.toISOString()}`);

    // Extensible hook spot for future Slack/Discord/Webhook/Email integration
  }

  async notifyRecovery(
    endpoint: MonitoredEndpoint,
    check: MonitoringCheck,
    alert: AlertEvent
  ): Promise<void> {
    console.log(
      `❇️ [ALERT RECOVERY] Endpoint '${endpoint.name}' (${endpoint.url}) has RECOVERED!`
    );
    console.log(
      `   Status Code: ${check.statusCode} | Response Time: ${check.responseTime}ms`
    );
    console.log(`   Event ID: ${alert.id} | Timestamp: ${alert.createdAt.toISOString()}`);

    // Extensible hook spot for future Slack/Discord/Webhook/Email integration
  }
}

export const notificationService = new NotificationService();
