import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { GoogleTokenRefreshService } from './google-token-refresh-service';
import { ServiceRegistry } from './service-registry';
import { TokenManagerEvents } from '../interfaces/token-manager';
import { createMockTokenManager, createRefreshFailureTokenManager } from '../test/mock-token-manager';
import { TEST_TIMEOUT, RETRY_DELAY, sleep } from '../test/setup';
import { logger } from '../utils/logger';

jest.mock('../utils/logger');

describe('GoogleTokenRefreshService', () => {
  let refreshService: GoogleTokenRefreshService;
  let registry: ServiceRegistry;

  const config = {
    warningThreshold: 3600000,
    criticalThreshold: 900000,
    retryDelay: RETRY_DELAY,
    maxRetryAttempts: 3
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (logger.error as jest.Mock).mockImplementation(() => {});
    registry = new ServiceRegistry();
    refreshService = new GoogleTokenRefreshService(registry, config);
  });

  it('should detect expiring tokens', async () => {
    const tokenManager = createMockTokenManager('test-service');
    jest.spyOn(tokenManager, 'validateToken').mockResolvedValue({
      isValid: true,
      expiresIn: config.warningThreshold - 1000
    });
    registry.register('test-service', tokenManager);

    const warningEvents: string[] = [];
    refreshService.on(TokenManagerEvents.WARNING, serviceName => {
      warningEvents.push(serviceName);
    });

    await refreshService.start();
    await sleep(RETRY_DELAY);
    refreshService.stop();

    expect(warningEvents).toContain('test-service');
  }, TEST_TIMEOUT);

  it('should handle refresh failures', async () => {
    const tokenManager = createRefreshFailureTokenManager('test-service');
    registry.register('test-service', tokenManager);

    const errorEvents: string[] = [];
    refreshService.on(TokenManagerEvents.ERROR, serviceName => {
      errorEvents.push(serviceName);
    });

    await refreshService.start();
    await sleep(RETRY_DELAY * config.maxRetryAttempts);
    refreshService.stop();

    expect(errorEvents).toContain('test-service');
  }, TEST_TIMEOUT);

  it('should retry failed operations', async () => {
    const tokenManager = createRefreshFailureTokenManager('test-service');
    const validateSpy = jest.spyOn(tokenManager, 'validateToken');
    registry.register('test-service', tokenManager);

    await refreshService.start();
    await sleep(RETRY_DELAY * config.maxRetryAttempts);
    refreshService.stop();

    expect(validateSpy).toHaveBeenCalledTimes(config.maxRetryAttempts);
  }, TEST_TIMEOUT);

  it('should emit critical event for critically low tokens', async () => {
    const tokenManager = createMockTokenManager('test-service');
    jest.spyOn(tokenManager, 'validateToken').mockResolvedValue({
      isValid: true,
      expiresIn: config.criticalThreshold - 1000
    });
    registry.register('test-service', tokenManager);

    const criticalEvents: string[] = [];
    refreshService.on(TokenManagerEvents.CRITICAL, serviceName => {
      criticalEvents.push(serviceName);
    });

    await refreshService.start();
    await sleep(RETRY_DELAY);
    refreshService.stop();

    expect(criticalEvents).toContain('test-service');
  }, TEST_TIMEOUT);

  afterEach(() => {
    refreshService.stop();
    jest.clearAllTimers();
  });
});