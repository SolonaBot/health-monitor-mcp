import { EventEmitter } from 'events';
import { TokenManager, TokenValidationResult, TokenRefreshResult } from '../interfaces/token-manager';
import { OAuth2Client } from 'google-auth-library';
import { logger } from '../utils/logger';

export class MockTokenManager extends EventEmitter implements TokenManager {
  constructor(public readonly service: string) {
    super();
  }

  private _isValid = true;
  private _expiresIn = 3600000; // 1 hour

  async validateToken(): Promise<TokenValidationResult> {
    return {
      isValid: this._isValid,
      expiresIn: this._expiresIn
    };
  }

  async refreshToken(): Promise<TokenRefreshResult> {
    this._isValid = true;
    this._expiresIn = 3600000;
    return { success: true };
  }

  async getHealthStatus(): Promise<{ isHealthy: boolean; error?: Error }> {
    const validation = await this.validateToken();
    return {
      isHealthy: validation.isValid,
      error: validation.error
    };
  }

  async getOAuth2Client(): Promise<OAuth2Client> {
    return new OAuth2Client();
  }

  // Test helper methods
  setValidity(isValid: boolean): void {
    this._isValid = isValid;
  }

  setExpiresIn(expiresIn: number): void {
    this._expiresIn = expiresIn;
  }
}

export function createMockTokenManager(service: string): MockTokenManager {
  return new MockTokenManager(service);
}