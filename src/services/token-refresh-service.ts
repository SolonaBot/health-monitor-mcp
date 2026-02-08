import { EventEmitter } from 'events';
import { TokenManager } from '../interfaces/token-manager';
import { TokenManagerEvents } from '../constants/token-events';
import logger from '../utils/logger';

export interface RefreshServiceConfig {
  refreshInterval?: number;
  warningThreshold?: number;
  criticalThreshold?: number;
}

export class TokenRefreshService extends EventEmitter {
  private managers: Map<string, TokenManager>;
  private refreshInterval: number;
  private warningThreshold: number;
  private criticalThreshold: number;
  private timer: NodeJS.Timeout | null = null;

  constructor(config: RefreshServiceConfig) {
    super();
    this.managers = new Map();
    this.refreshInterval = config.refreshInterval || 300000; // 5 minutes
    this.warningThreshold = config.warningThreshold || 3600000; // 1 hour
    this.criticalThreshold = config.criticalThreshold || 900000; // 15 minutes
  }

  async start(): Promise<void> {
    logger.info('Starting token refresh service');
    await this.checkAll();
    this.timer = setInterval(() => this.checkAll(), this.refreshInterval);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  registerManager(manager: TokenManager): void {
    this.managers.set(manager.service, manager);
    logger.info(`Registered token manager for ${manager.service}`);
  }

  unregisterManager(serviceName: string): void {
    if (this.managers.has(serviceName)) {
      this.managers.delete(serviceName);
      logger.info(`Unregistered token manager for ${serviceName}`);
    }
  }

  private async checkAll(): Promise<void> {
    for (const [serviceName, manager] of this.managers.entries()) {
      try {
        const validation = await manager.validateToken();
        
        if (!validation.isValid) {
          if (validation.expiresIn && validation.expiresIn <= this.criticalThreshold) {
            logger.error(`Token critically expiring for ${serviceName}`);
            this.emit(TokenManagerEvents.CRITICAL, serviceName, validation.expiresIn);
            await this.refreshToken(serviceName, manager);
          } else if (validation.expiresIn && validation.expiresIn <= this.warningThreshold) {
            logger.warn(`Token expiring soon for ${serviceName}`);
            this.emit(TokenManagerEvents.WARNING, serviceName, validation.expiresIn);
            await this.refreshToken(serviceName, manager);
          }
        }
      } catch (error) {
        logger.error(`Error checking token for ${serviceName}`, { error });
        this.emit(TokenManagerEvents.ERROR, serviceName, error);
      }
    }
  }

  private async refreshToken(serviceName: string, manager: TokenManager): Promise<void> {
    try {
      const result = await manager.refreshToken();
      if (result.success) {
        logger.info(`Successfully refreshed token for ${serviceName}`);
        this.emit(TokenManagerEvents.REFRESH, serviceName);
      } else {
        throw result.error || new Error('Token refresh failed');
      }
    } catch (error) {
      logger.error(`Failed to refresh token for ${serviceName}`, { error });
      this.emit(TokenManagerEvents.ERROR, serviceName, error);
      throw error;
    }
  }

  async getStatus(): Promise<Record<string, { isValid: boolean; expiresIn?: number; error?: Error }>> {
    const status: Record<string, { isValid: boolean; expiresIn?: number; error?: Error }> = {};

    for (const [serviceName, manager] of this.managers.entries()) {
      try {
        const validation = await manager.validateToken();
        status[serviceName] = {
          isValid: validation.isValid,
          expiresIn: validation.expiresIn,
          error: validation.error
        };
      } catch (error) {
        status[serviceName] = {
          isValid: false,
          error: error as Error
        };
      }
    }

    return status;
  }
}