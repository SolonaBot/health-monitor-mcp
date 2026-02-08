import { EventEmitter } from 'events';
import { TokenManager, TokenValidationResult, TokenRefreshResult, TokenInfo } from '../interfaces/token-manager';
import { OAuth2Client, Credentials } from 'google-auth-library';
import { TokenManagerEvents } from '../interfaces/token-manager';
import { logger } from '../utils/logger';

export class GmailTokenManager extends EventEmitter implements TokenManager {
  private oauth2Client: OAuth2Client | null = null;

  constructor(
    public readonly service: string,
    private tokenPath: string,
    private oauthKeysPath: string
  ) {
    super();
  }

  async validateToken(): Promise<TokenValidationResult> {
    if (!this.oauth2Client) {
      await this.initOAuth2Client();
    }

    try {
      const credentials = await this.oauth2Client!.getAccessToken();
      const tokens = credentials.res?.data as TokenInfo;
      
      if (!tokens || !tokens.expiry_date) {
        return {
          isValid: false,
          error: new Error('No expiry date found for token')
        };
      }

      const now = Date.now();
      const expiresIn = tokens.expiry_date - now;

      if (expiresIn <= 0) {
        return {
          isValid: false,
          error: new Error('Token expired'),
          expiresIn
        };
      }

      return {
        isValid: true,
        expiresIn
      };
    } catch (error) {
      logger.error('Failed to validate token:', error);
      return {
        isValid: false,
        error: error instanceof Error ? error : new Error('Token validation failed')
      };
    }
  }

  async refreshToken(): Promise<TokenRefreshResult> {
    try {
      if (!this.oauth2Client) {
        await this.initOAuth2Client();
      }

      const { credentials } = await this.oauth2Client!.refreshAccessToken();
      this.oauth2Client!.setCredentials(credentials);

      logger.info(`Successfully refreshed token for ${this.service}`);
      return { success: true };
    } catch (error) {
      logger.error(`Failed to refresh token for ${this.service}:`, error);
      return {
        success: false,
        error: error instanceof Error ? error : new Error('Token refresh failed')
      };
    }
  }

  async getOAuth2Client(): Promise<OAuth2Client> {
    if (!this.oauth2Client) {
      await this.initOAuth2Client();
    }
    return this.oauth2Client!;
  }

  private async initOAuth2Client(): Promise<void> {
    try {
      // This is a mock implementation for testing
      this.oauth2Client = new OAuth2Client();
      const mockTokens: Credentials = {
        access_token: 'mock_token',
        refresh_token: 'mock_refresh_token',
        expiry_date: Date.now() + 3600000 // 1 hour from now
      };
      this.oauth2Client.setCredentials(mockTokens);
    } catch (error) {
      logger.error(`Failed to initialize OAuth2Client for ${this.service}:`, error);
      throw error;
    }
  }

  async getHealthStatus(): Promise<{ isHealthy: boolean; error?: Error }> {
    try {
      const validation = await this.validateToken();
      return {
        isHealthy: validation.isValid,
        error: validation.error
      };
    } catch (error) {
      return {
        isHealthy: false,
        error: error instanceof Error ? error : new Error('Health check failed')
      };
    }
  }
}