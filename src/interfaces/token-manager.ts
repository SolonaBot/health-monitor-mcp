import { OAuth2Client } from 'google-auth-library';
import { EventEmitter } from 'events';

export interface TokenValidationResult {
  isValid: boolean;
  expiresIn?: number;
  error?: Error;
}

export interface TokenRefreshResult {
  success: boolean;
  error?: Error;
}

export interface ServiceConfig {
  name: string;
  healthEndpoint: string;
  requiredFields: string[];
  tokenPath: string;
  oauthKeysPath: string;
}

export interface TokenManager extends EventEmitter {
  service: string;
  validateToken(): Promise<TokenValidationResult>;
  refreshToken(): Promise<TokenRefreshResult>;
  getHealthStatus(): Promise<{
    isHealthy: boolean;
    error?: Error;
  }>;
  getOAuth2Client(): Promise<OAuth2Client>;
}

export interface TokenInfo {
  access_token: string;
  refresh_token?: string;
  scope: string;
  token_type: string;
  expiry_date: number;
}

export enum TokenManagerEvents {
  WARNING = 'warning',
  ERROR = 'error',
  REFRESH = 'refresh',
  CRITICAL = 'critical'
}