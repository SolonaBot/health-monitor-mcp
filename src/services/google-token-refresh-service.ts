import { TokenManager, TokenManagerEvents } from '../interfaces/token-manager';
import { ServiceRegistry } from './service-registry';
import { logger } from '../utils/logger';
import { EventEmitter } from 'events';

export interface GoogleTokenRefreshConfig {
  warningThreshold: number;
  criticalThreshold: number;
  retryDelay: number;
  maxRetryAttempts: number;
}

export class GoogleTokenRefreshService extends EventEmitter {
  private isRunning = false;
  private retryAttempts = new Map<string, number>();
  private validationPromises = new Map<string, Promise<void>>();

  constructor(
    private registry: ServiceRegistry,
    private config: GoogleTokenRefreshConfig
  ) {
    super();
  }

  async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    await this.validateAllTokens();
  }

  stop(): void {
    this.isRunning = false;
    this.retryAttempts.clear();
    this.validationPromises.clear();
  }

  private async validateAllTokens(): Promise<void> {
    if (!this.isRunning) return;

    const services = this.registry.getAllServices();
    
    for (const [name, manager] of services.entries()) {
      if (!this.isRunning) break;
      if (this.validationPromises.has(name)) continue;

      const promise = this.validateAndRefreshToken(name, manager);
      this.validationPromises.set(name, promise);
      
      // Clean up promise after completion
      promise.finally(() => {
        if (this.validationPromises.get(name) === promise) {
          this.validationPromises.delete(name);
        }
      });
    }
  }

  private async validateAndRefreshToken(name: string, manager: TokenManager): Promise<void> {
    let attempts = 0;

    while (this.isRunning && attempts < this.config.maxRetryAttempts) {
      try {
        const validation = await manager.validateToken();
        
        if (!validation.isValid) {
          await this.handleValidationError(name, validation.error);
          attempts++;
          continue;
        }

        if (validation.expiresIn <= this.config.criticalThreshold) {
          this.emit(TokenManagerEvents.CRITICAL, name);
          const refreshResult = await manager.refreshToken();
          
          if (refreshResult.success) {
            this.emit(TokenManagerEvents.REFRESH, name);
            this.registry.updateStatus(name, { isHealthy: true });
            this.retryAttempts.delete(name);
            return;
          } else {
            await this.handleValidationError(name, refreshResult.error);
          }
        } else if (validation.expiresIn <= this.config.warningThreshold) {
          this.emit(TokenManagerEvents.WARNING, name);
        }

        return;
      } catch (error) {
        await this.handleValidationError(name, error instanceof Error ? error : new Error('Unknown error'));
        attempts++;
      }
      
      if (attempts < this.config.maxRetryAttempts && this.isRunning) {
        await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
      }
    }

    if (attempts >= this.config.maxRetryAttempts) {
      this.emit(TokenManagerEvents.ERROR, name);
      this.registry.updateStatus(name, { 
        isHealthy: false, 
        error: new Error('Max retry attempts reached')
      });
    }
  }

  private async handleValidationError(name: string, error?: Error): Promise<void> {
    const attempts = this.retryAttempts.get(name) || 0;
    this.retryAttempts.set(name, attempts + 1);
    logger.warn(`Validation failed for ${name}, attempt ${attempts + 1}/${this.config.maxRetryAttempts}`);
  }
}