import { describe, expect, it, jest, beforeEach, afterEach } from '@jest/globals';
import { ServiceRegistry } from './service-registry';
import { TokenManagerEvents } from '../interfaces/token-manager';
import { GoogleTokenRefreshService } from './google-token-refresh-service';
import { createMockTokenManager } from '../test/mock-token-manager';
import { sleep } from '../test/setup';
import { logger } from '../utils/logger';

jest.mock('../utils/logger');

describe('TokenRefreshService Integration', () => {
  let refreshService: GoogleTokenRefreshService;
  let registry: ServiceRegistry;
  let mockManager: ReturnType<typeof createMockTokenManager>;

  const config = {
    warningThreshold: 3600000,
    criticalThreshold: 900000,
    retryDelay: 10, // Very short delay for tests
    maxRetryAttempts: 2
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (logger.error as jest.Mock).mockImplementation(() => {});
    
    registry = new ServiceRegistry();
    refreshService = new GoogleTokenRefreshService(registry, config);
    mockManager = createMockTokenManager('test-service');
  });

  afterEach(async () => {
    refreshService.stop();
    registry.clear();
    await sleep(10); // Short cleanup delay
  });

  it('should handle critical token expiration', async () => {
    // Setup
    const validateSpy = jest.spyOn(mockManager, 'validateToken')
      .mockResolvedValueOnce({
        isValid: true,
        expiresIn: config.criticalThreshold - 1000
      });
    
    const refreshSpy = jest.spyOn(mockManager, 'refreshToken')
      .mockResolvedValueOnce({ success: true });
    
    registry.register('test-service', mockManager);

    const events = {
      critical: [] as string[],
      refresh: [] as string[]
    };

    refreshService.on(TokenManagerEvents.CRITICAL, (name) => events.critical.push(name));
    refreshService.on(TokenManagerEvents.REFRESH, (name) => events.refresh.push(name));

    // Act
    await refreshService.start();
    await sleep(20); // Wait for validation and refresh

    // Assert
    expect(validateSpy).toHaveBeenCalledTimes(1);
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(events.critical).toContain('test-service');
    expect(events.refresh).toContain('test-service');

    const status = registry.getStatus('test-service');
    expect(status.isHealthy).toBe(true);
  });

  it('should handle failed token validation', async () => {
    // Setup
    const validateSpy = jest.spyOn(mockManager, 'validateToken')
      .mockRejectedValue(new Error('Validation failed'));
    
    registry.register('test-service', mockManager);
    
    const errorEvents: string[] = [];
    refreshService.on(TokenManagerEvents.ERROR, (name) => {
      errorEvents.push(name);
    });

    // Act
    await refreshService.start();
    
    // Wait for retries to complete
    await sleep(config.retryDelay * (config.maxRetryAttempts + 1));
    
    // Assert
    expect(validateSpy).toHaveBeenCalledTimes(config.maxRetryAttempts);
    expect(errorEvents).toContain('test-service');

    const status = registry.getStatus('test-service');
    expect(status.isHealthy).toBe(false);
    expect(status.error).toBeDefined();
  });
});