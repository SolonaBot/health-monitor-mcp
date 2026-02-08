/**
 * Represents the health status of a service
 */
export interface ServiceStatus {
  /** The name of the service */
  name: string;
  
  /** Whether the service is currently healthy */
  isHealthy: boolean;
  
  /** Timestamp of the last health check */
  lastHealthCheck: Date;
  
  /** Error message if service is unhealthy, null otherwise */
  error: string | null;
}

/**
 * Configuration options for health checks
 */
export interface HealthCheckConfig {
  /** How often to check service health (ms) */
  interval: number;
  
  /** Warning threshold before token expires (ms) */
  warningThreshold: number;
  
  /** Critical threshold before token expires (ms) */
  criticalThreshold: number;
  
  /** Delay between retry attempts (ms) */
  retryDelay: number;
  
  /** Maximum number of retry attempts */
  maxRetryAttempts: number;
}