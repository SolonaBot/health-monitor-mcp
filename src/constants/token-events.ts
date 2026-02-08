// Monitoring intervals in milliseconds
export const TOKEN_CHECK_INTERVAL = 300000;  // 5 minutes
export const TOKEN_WARNING_THRESHOLD = 3600000;  // 1 hour
export const TOKEN_CRITICAL_THRESHOLD = 900000;  // 15 minutes

// Retry configuration
export const TOKEN_RETRY_DELAY = 60000;  // 1 minute
export const TOKEN_MAX_RETRY_ATTEMPTS = 3;

// Event types for token manager
export enum TokenManagerEvents {
  WARNING = 'warning',
  ERROR = 'error',
  REFRESH = 'refresh',
  CRITICAL = 'critical'
}

// Event types for health check service
export enum HealthCheckEvents {
  CHECK_START = 'check:start',
  CHECK_COMPLETE = 'check:complete',
  CHECK_ERROR = 'check:error',
  SERVICE_HEALTHY = 'service:healthy',
  SERVICE_UNHEALTHY = 'service:unhealthy',
  SERVICE_WARNING = 'service:warning',
  SERVICE_CRITICAL = 'service:critical'
}

// Event types for notification service
export enum NotificationEvents {
  NOTIFICATION_SENT = 'notification:sent',
  NOTIFICATION_ERROR = 'notification:error'
}

// Event types for monitor service
export enum MonitorEvents {
  START = 'monitor:start',
  STOP = 'monitor:stop',
  ERROR = 'monitor:error',
  WARNING = 'monitor:warning',
  CRITICAL = 'monitor:critical'
}

// Event types for general service operations
export enum ServiceEvents {
  REGISTERED = 'service:registered',
  UNREGISTERED = 'service:unregistered',
  STALE = 'service:stale',
  RECOVERED = 'service:recovered'
}