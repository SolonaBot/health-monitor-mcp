import { TokenManager } from './token-manager';

/**
 * Represents a service in the registry
 */
export interface RegistryService {
  /** Name of the service */
  name: string;
  
  /** Token manager for the service */
  manager: TokenManager;
  
  /** Whether the service is currently healthy */
  isHealthy: boolean;
  
  /** Timestamp of last health check */
  lastHealthCheck: number;
  
  /** Timestamp of last token refresh attempt */
  lastRefreshAttempt: number;
  
  /** Whether the last refresh attempt was successful */
  lastRefreshSuccess: boolean;
  
  /** Last error encountered, if any */
  lastError?: Error;
}

/**
 * Interface for the service registry
 */
export interface ServiceRegistryInterface {
  /** Register a new service with its token manager */
  register(serviceName: string, manager: TokenManager): void;
  
  /** Unregister a service */
  unregister(serviceName: string): void;
  
  /** Get all registered services */
  getAll(): Record<string, RegistryService>;
  
  /** Update health check status */
  updateHealthCheck(serviceName: string, isHealthy: boolean, error?: Error): void;
  
  /** Update refresh attempt status */
  updateRefreshAttempt(serviceName: string, success: boolean, error?: Error): void;
  
  /** Get services that haven't been checked within threshold */
  getStaleServices(threshold: number): RegistryService[];
  
  /** Get services marked as unhealthy */
  getUnhealthyServices(): RegistryService[];
  
  /** Clear all registered services */
  clear(): void;
}