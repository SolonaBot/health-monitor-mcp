import { Config } from '../interfaces/config';
import { ServiceConfig } from '../interfaces/token-manager';
import {
  TOKEN_CHECK_INTERVAL,
  TOKEN_WARNING_THRESHOLD,
  TOKEN_CRITICAL_THRESHOLD,
  TOKEN_RETRY_DELAY,
  TOKEN_MAX_RETRY_ATTEMPTS
} from '../constants/events';
import { DEFAULT_EMAIL_FROM } from '../constants/notification';
import path from 'path';
import { EventEmitter } from 'events';

const baseDir = process.cwd();
const getPath = (relativePath: string) => path.join(baseDir, relativePath);

const defaultServices: Record<string, ServiceConfig> = {
  calendar: {
    name: 'calendar',
    healthEndpoint: 'https://www.googleapis.com/calendar/v3/users/me/calendarList',
    requiredFields: ['items'],
    tokenPath: getPath('tokens/calendar-tokens.json'),
    oauthKeysPath: getPath('keys/calendar-oauth.keys.json')
  },
  drive: {
    name: 'drive',
    healthEndpoint: 'https://www.googleapis.com/drive/v3/about',
    requiredFields: ['user', 'storageQuota'],
    tokenPath: getPath('tokens/drive-tokens.json'),
    oauthKeysPath: getPath('keys/drive-oauth.keys.json')
  },
  sheets: {
    name: 'sheets',
    healthEndpoint: 'https://sheets.googleapis.com/v4/spreadsheets',
    requiredFields: ['sheets', 'properties'],
    tokenPath: getPath('tokens/sheets-tokens.json'),
    oauthKeysPath: getPath('keys/sheets-oauth.keys.json')
  },
  docs: {
    name: 'docs',
    healthEndpoint: 'https://docs.googleapis.com/v1/documents',
    requiredFields: ['title', 'documentId'],
    tokenPath: getPath('tokens/docs-tokens.json'),
    oauthKeysPath: getPath('keys/docs-oauth.keys.json')
  }
};

const defaultConfig: Config = {
  monitoring: {
    interval: parseInt(process.env.HEALTH_CHECK_INTERVAL || TOKEN_CHECK_INTERVAL.toString(), 10),
    warningThreshold: parseInt(process.env.WARNING_THRESHOLD || TOKEN_WARNING_THRESHOLD.toString(), 10),
    criticalThreshold: parseInt(process.env.CRITICAL_THRESHOLD || TOKEN_CRITICAL_THRESHOLD.toString(), 10),
    retryDelay: parseInt(process.env.RETRY_DELAY || TOKEN_RETRY_DELAY.toString(), 10),
    maxRetryAttempts: parseInt(process.env.MAX_RETRY_ATTEMPTS || TOKEN_MAX_RETRY_ATTEMPTS.toString(), 10),
  },
  notifications: {
    email: {
      enabled: process.env.EMAIL_NOTIFICATIONS_ENABLED === 'true',
      to: (process.env.NOTIFICATION_EMAIL_TO || '').split(',').filter(Boolean),
      from: process.env.NOTIFICATION_EMAIL_FROM || DEFAULT_EMAIL_FROM
    },
    slack: {
      enabled: process.env.SLACK_NOTIFICATIONS_ENABLED === 'true',
      webhook: process.env.SLACK_WEBHOOK_URL
    }
  },
  services: defaultServices
};

let configInstance: Config = { ...defaultConfig };
const configEmitter = new EventEmitter();

export function getConfig(): Config {
  return { ...configInstance };
}

export function resetConfig(): void {
  configInstance = { ...defaultConfig };
  configEmitter.emit('reset');
}

export function updateConfig(section: keyof Config, field: string, value: unknown): void {
  if (!configInstance) {
    configInstance = { ...defaultConfig };
  }

  const config = configInstance as any; // Use any to allow indexing by string
  if (config[section] && typeof config[section] === 'object') {
    config[section][field] = value;
  }
}

export function validateConfig(config: Partial<Config>): void {
  if (config.services) {
    for (const [serviceName, service] of Object.entries(config.services)) {
      if (!service.tokenPath || !service.oauthKeysPath) {
        throw new Error(`Missing required token paths for service: ${serviceName}`);
      }
    }
  }
}

export const config = configInstance;

export { configEmitter };
export type { Config, ServiceConfig };