import { TokenManager } from '../interfaces/token-manager';
import { logger } from '../utils/logger';

interface ServiceStatus {
  isHealthy: boolean;
  lastCheck?: Date;
  lastRefreshAttempt?: Date;
  error?: Error;
}

export class ServiceRegistry {
  private services = new Map<string, TokenManager>();
  private status = new Map<string, ServiceStatus>();

  register(name: string, manager: TokenManager): void {
    this.services.set(name, manager);
    this.status.set(name, { isHealthy: true });
    logger.info(`Registered service: ${name}`);
  }

  unregister(name: string): void {
    this.services.delete(name);
    this.status.delete(name);
    logger.info(`Unregistered service: ${name}`);
  }

  getAllServices(): Map<string, TokenManager> {
    return new Map(this.services);
  }

  getService(name: string): TokenManager | undefined {
    return this.services.get(name);
  }

  getStatus(name: string): ServiceStatus {
    return this.status.get(name) || { isHealthy: false };
  }

  updateStatus(name: string, update: Partial<ServiceStatus>): void {
    if (!this.services.has(name)) {
      logger.warn(`Attempted to update status for unknown service: ${name}`);
      return;
    }

    const current = this.getStatus(name);
    this.status.set(name, { ...current, ...update });
  }

  updateLastCheck(name: string): void {
    this.updateStatus(name, { lastCheck: new Date() });
  }

  updateLastRefreshAttempt(name: string): void {
    this.updateStatus(name, { lastRefreshAttempt: new Date() });
  }

  clear(): void {
    this.services.clear();
    this.status.clear();
    logger.info('Registry cleared');
  }

  getStaleServices(threshold: number): string[] {
    const now = Date.now();
    const stale: string[] = [];

    for (const [name, status] of this.status.entries()) {
      if (!status.lastCheck) {
        stale.push(name);
        continue;
      }

      const timeSinceLastCheck = now - status.lastCheck.getTime();
      if (timeSinceLastCheck > threshold) {
        stale.push(name);
      }
    }

    return stale;
  }

  getUnhealthyServices(): string[] {
    return Array.from(this.status.entries())
      .filter(([_, status]) => !status.isHealthy)
      .map(([name]) => name);
  }
}