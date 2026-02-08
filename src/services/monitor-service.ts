import { EventEmitter } from 'events';
import { NotificationService } from './notification-service';
import { GoogleTokenRefreshService } from './google-token-refresh-service';
import { ServiceRegistry } from './service-registry';
import { Config, NotificationConfig } from '../interfaces/config';
import { TokenEvents, HealthCheckEvents, MonitorEvents } from '../constants/events';
import logger from '../utils/logger';

export class MonitorService extends EventEmitter {
  private readonly notificationService: NotificationService;
  private readonly tokenRefreshService: GoogleTokenRefreshService;
  private readonly registry: ServiceRegistry;
  private readonly config: Config['monitoring'];
  private isRunning: boolean = false;

  constructor(config: Config) {
    super();
    this.registry = new ServiceRegistry();
    this.notificationService = new NotificationService(config.notifications.email);
    this.tokenRefreshService = new GoogleTokenRefreshService(
      this.registry,
      {
        warningThreshold: config.monitoring.warningThreshold,
        criticalThreshold: config.monitoring.criticalThreshold,
        retryDelay: config.monitoring.retryDelay,
        maxRetryAttempts: config.monitoring.maxRetryAttempts
      }
    );
    this.config = config.monitoring;
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.tokenRefreshService.on(TokenEvents.WARNING, (serviceName: string) => {
      const notification: NotificationConfig = {
        subject: 'Token Warning',
        message: `Token for ${serviceName} is nearing expiration`,
        level: 'warning',
        service: serviceName
      };
      this.notificationService.send(notification);
    });

    this.tokenRefreshService.on(TokenEvents.ERROR, (serviceName: string, error: Error) => {
      const notification: NotificationConfig = {
        subject: 'Token Error',
        message: `Error with token for ${serviceName}: ${error.message}`,
        level: 'error',
        service: serviceName,
        error
      };
      this.notificationService.send(notification);
    });

    this.tokenRefreshService.on(TokenEvents.CRITICAL, (serviceName: string) => {
      const notification: NotificationConfig = {
        subject: 'Critical Token Alert',
        message: `Token for ${serviceName} is critically close to expiration`,
        level: 'critical',
        service: serviceName
      };
      this.notificationService.send(notification);
    });

    this.registry.on(HealthCheckEvents.SERVICE_UNHEALTHY, (serviceName: string) => {
      const notification: NotificationConfig = {
        subject: 'Service Health Alert',
        message: `Service ${serviceName} is unhealthy`,
        level: 'critical',
        service: serviceName
      };
      this.notificationService.send(notification);
    });

    this.registry.on(HealthCheckEvents.SERVICE_STALE, (serviceName: string) => {
      const notification: NotificationConfig = {
        subject: 'Service Health Warning',
        message: `Service ${serviceName} has stale health status`,
        level: 'warning',
        service: serviceName
      };
      this.notificationService.send(notification);
    });
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }

    try {
      this.isRunning = true;
      await this.tokenRefreshService.start();
      this.emit(MonitorEvents.START);
    } catch (error) {
      this.isRunning = false;
      const notification: NotificationConfig = {
        subject: 'Monitor Service Error',
        message: `Failed to start monitor service: ${error instanceof Error ? error.message : 'Unknown error'}`,
        level: 'critical'
      };
      this.notificationService.send(notification);
      this.emit(MonitorEvents.ERROR, error);
      throw error;
    }
  }

  stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.tokenRefreshService.stop();
    this.emit(MonitorEvents.STOP);
  }

  getRegistry(): ServiceRegistry {
    return this.registry;
  }
}