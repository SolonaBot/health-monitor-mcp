import { EventEmitter } from 'events';
import { ServiceRegistry } from './service-registry';
import { NotificationService } from './notification-service';
import { ServiceStatus } from '../interfaces/health-check';
import { logger } from '../utils/logger';
import { TokenManagerEvents } from '../constants/token-events';

export class HealthCheckService extends EventEmitter {
  private registry: ServiceRegistry;
  private notificationService: NotificationService;
  private checkInterval: NodeJS.Timeout | null = null;
  
  constructor(
    registry: ServiceRegistry,
    notificationService: NotificationService
  ) {
    super();
    this.registry = registry;
    this.notificationService = notificationService;
  }

  async start(interval: number = 300000): Promise<void> {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    await this.checkAllServices();

    this.checkInterval = setInterval(async () => {
      try {
        await this.checkAllServices();
      } catch (error) {
        logger.error('Failed to check services:', error);
      }
    }, interval);
  }

  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  async checkAllServices(): Promise<void> {
    const services = this.registry.getAll();
    
    for (const [name] of Object.entries(services)) {
      try {
        await this.checkService(name);
      } catch (error) {
        logger.error(`Failed to check service ${name}:`, error);
      }
    }
  }

  async checkService(serviceName: string): Promise<ServiceStatus> {
    const manager = this.registry.getManager(serviceName);
    
    try {
      const result = await manager.validateToken();
      
      if (!result.isValid) {
        if (result.expiresIn && result.expiresIn < 3600000) { // 1 hour
          this.emit(TokenManagerEvents.WARNING, serviceName);
        }

        const error = result.error?.message || 'Token validation failed';
        this.registry.updateHealthCheck(serviceName, false, error);
        
        await this.notificationService.sendHealthAlert({
          serviceName,
          status: 'unhealthy',
          error
        });

        return this.registry.getStatus(serviceName);
      }

      this.registry.updateHealthCheck(serviceName, true);
      return this.registry.getStatus(serviceName);

    } catch (error) {
      this.emit(TokenManagerEvents.ERROR, serviceName);
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.registry.updateHealthCheck(serviceName, false, errorMessage);

      try {
        await this.notificationService.sendHealthAlert({
          serviceName,
          status: 'error',
          error: errorMessage
        });
      } catch (notifyError) {
        logger.error('Failed to send notification:', notifyError);
      }

      return this.registry.getStatus(serviceName);
    }
  }

  getStatus(serviceName?: string): Record<string, ServiceStatus> | ServiceStatus {
    if (serviceName) {
      return this.registry.getStatus(serviceName);
    }
    
    const services = this.registry.getAll();
    const result: Record<string, ServiceStatus> = {};
    
    for (const [name, data] of Object.entries(services)) {
      result[name] = data.status;
    }
    
    return result;
  }

  getAllServicesStatus(): ServiceStatus[] {
    const services = this.registry.getAll();
    return Object.values(services).map(data => data.status);
  }
}