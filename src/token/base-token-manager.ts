import { EventEmitter } from 'events';
import { OAuth2Client } from 'google-auth-library';
import { promises as fs } from 'fs';
import {
  TokenManager,
  TokenValidationResult,
  TokenRefreshResult,
  TokenManagerEvents
} from '../interfaces/token-manager';
import logger from '../utils/logger';

export abstract class BaseTokenManager extends EventEmitter implements TokenManager {
  protected oauth2Client: OAuth2Client | null = null;
  protected tokenPath: string;
  protected oauthKeysPath: string;

  constructor(
    public readonly service: string,
    tokenPath: string,
    oauthKeysPath: string
  ) {
    super();
    this.tokenPath = tokenPath;
    this.oauthKeysPath = oauthKeysPath;
  }

  abstract getOAuth2Client(): Promise<OAuth2Client>;

  async validateToken(): Promise<TokenValidationResult> {
    try {
      const client = await this.getOAuth2Client();
      if (!client) {
        throw new Error('OAuth2 client not initialized');
      }

      const { token } = await client.getAccessToken();
      if (!token) {
        return { isValid: false, error: new Error('No token available') };
      }

      const info = await client.getTokenInfo(token);
      const expiresIn = info.expiry_date ? info.expiry_date - Date.now() : undefined;

      return {
        isValid: expiresIn ? expiresIn > 0 : false,
        expiresIn,
        error: undefined
      };
    } catch (error) {
      logger.error(`Token validation failed for ${this.service}`, { error });
      return {
        isValid: false,
        error: error as Error
      };
    }
  }

  async refreshToken(): Promise<TokenRefreshResult> {
    try {
      const client = await this.getOAuth2Client();
      if (!client) {
        throw new Error('OAuth2 client not initialized');
      }

      const { credentials } = await client.refreshAccessToken();
      await fs.writeFile(this.tokenPath, JSON.stringify(credentials));

      logger.info(`Token refreshed for ${this.service}`);
      this.emit(TokenManagerEvents.REFRESH, this.service);

      return {
        success: true
      };
    } catch (error) {
      logger.error(`Token refresh failed for ${this.service}`, { error });
      this.emit(TokenManagerEvents.ERROR, this.service, error);

      return {
        success: false,
        error: error as Error
      };
    }
  }

  async getHealthStatus(): Promise<{ isHealthy: boolean; error?: Error }> {
    const validation = await this.validateToken();
    return {
      isHealthy: validation.isValid,
      error: validation.error
    };
  }
}