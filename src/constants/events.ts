// Token manager events
export enum TokenEvents {
  WARNING = 'token:warning',
  ERROR = 'token:error',
  REFRESH = 'token:refresh',
  CRITICAL = 'token:critical'
}

// Health check events
export enum HealthCheckEvents {
  CHECK_START = 'health:check:start',
  CHECK_COMPLETE = 'health:check:complete',
  CHECK_ERROR = 'health:check:error',
  SERVICE_HEALTHY = 'health:service:healthy',
  SERVICE_UNHEALTHY = 'health:service:unhealthy',
  SERVICE_WARNING = 'health:service:warning',
  SERVICE_CRITICAL = 'health:service:critical',
  SERVICE_STALE = 'health:service:stale'
}

// Notification events
export enum NotificationEvents {
  NOTIFICATION_SENT = 'notification:sent',
  NOTIFICATION_ERROR = 'notification:error'
}

// Monitor service events
export enum MonitorEvents {
  START = 'monitor:start',
  STOP = 'monitor:stop',
  ERROR = 'monitor:error',
  WARNING = 'monitor:warning',
  CRITICAL = 'monitor:critical'
}

// Service registry events
export enum ServiceRegistryEvents {
  SERVICE_REGISTERED = 'service:registered',
  SERVICE_UNREGISTERED = 'service:unregistered',
  HEALTH_CHECK_UPDATED = 'health:updated',
  REFRESH_ATTEMPT_UPDATED = 'refresh:updated'
}

// Health check intervals (in milliseconds)
export const HEALTH_CHECK_INTERVAL = 300000; // 5 minutes
export const HEALTH_WARNING_THRESHOLD = 3600000; // 1 hour
export const HEALTH_CRITICAL_THRESHOLD = 900000; // 15 minutes
export const HEALTH_STALE_THRESHOLD = 600000; // 10 minutes

// Token refresh intervals (in milliseconds)
export const TOKEN_CHECK_INTERVAL = 300000; // 5 minutes
export const TOKEN_WARNING_THRESHOLD = 3600000; // 1 hour
export const TOKEN_CRITICAL_THRESHOLD = 900000; // 15 minutes
export const TOKEN_RETRY_DELAY = 60000; // 1 minute
export const TOKEN_MAX_RETRY_ATTEMPTS = 3;