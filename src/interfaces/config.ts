import { ServiceConfig } from './token-manager';

export interface Config {
  services: Record<string, ServiceConfig>;
  monitoring: {
    interval: number;
    warningThreshold: number;
    criticalThreshold: number;
    retryDelay: number;
    maxRetryAttempts: number;
  };
  notifications: {
    email: {
      enabled: boolean;
      to: string[];
      from: string;
    };
    slack: {
      enabled: boolean;
      webhook?: string;
    };
  };
}

export interface GoogleTokenRefreshConfig {
  warningThreshold: number;
  criticalThreshold: number;
  retryDelay: number;
  maxRetryAttempts: number;
}

export interface NotificationConfig {
  subject: string;
  message: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  service?: string;
  error?: Error;
}