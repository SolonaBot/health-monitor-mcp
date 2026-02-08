import { Config } from './interfaces/config';
import { ServiceConfig } from './interfaces/token-manager';
import {
  TOKEN_CHECK_INTERVAL,
  TOKEN_WARNING_THRESHOLD,
  TOKEN_CRITICAL_THRESHOLD,
  TOKEN_RETRY_DELAY,
  TOKEN_MAX_RETRY_ATTEMPTS
} from './constants/events';
import { DEFAULT_EMAIL_FROM } from './constants/notification';
import path from 'path';
import { EventEmitter } from 'events';

const baseDir = process.cwd();
const getPath = (relativePath: string) => path.join(baseDir, relativePath);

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
  services: {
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
    }
  }
};

class ConfigManager {
  private static instance: Config;
  private static emitter = new EventEmitter();

  private static deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }

  static getConfig(): Config {
    if (!ConfigManager.instance) {
      ConfigManager.instance = ConfigManager.deepClone(defaultConfig);
    }
    return ConfigManager.deepClone(ConfigManager.instance);
  }

  static resetConfig(): void {
    ConfigManager.instance = ConfigManager.deepClone(defaultConfig);
    ConfigManager.emitter.emit('reset');
  }

  static updateConfig(section: keyof Config, field: string, value: unknown): void {
    if (!ConfigManager.instance) {
      ConfigManager.instance = ConfigManager.deepClone(defaultConfig);
    }

    const config = ConfigManager.instance as any;
    if (config[section] && typeof config[section] === 'object') {
      config[section][field] = value;
    }
  }

  static validateConfig(config: Partial<Config>): void {
    if (config.services) {
      for (const [serviceName, service] of Object.entries(config.services)) {
        if (!service.tokenPath || !service.oauthKeysPath) {
          throw new Error(`Missing required token paths for service: ${serviceName}`);
        }
      }
    }
  }

  static getEmitter(): EventEmitter {
    return ConfigManager.emitter;
  }
}

export const getConfig = ConfigManager.getConfig;
export const resetConfig = ConfigManager.resetConfig;
export const updateConfig = ConfigManager.updateConfig;
export const validateConfig = ConfigManager.validateConfig;
export const configEmitter = ConfigManager.getEmitter();

export type { Config, ServiceConfig };