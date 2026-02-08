import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { GoogleTokenRefreshService } from './google-token-refresh-service';
import { ServiceRegistry } from './service-registry';
import { TokenManagerEvents } from '../interfaces/token-manager';
import { createMockTokenManager, createExpiringTokenManager, createRefreshFailureTokenManager } from '../test/mock-token-manager';
import { TEST_TIMEOUT } from '../test/setup';
import { logger } from '../utils/logger';

jest.mock('../utils/logger');

describe('TokenRefreshService', () => {
  let refreshService: GoogleTokenRefreshService;
  let registry: ServiceRegistry;

  const config = {
    warningThreshold: 3600000, // 1 hour
    criticalThreshold: 900000, // 15 minutes
    retryDelay: 1000, // 1 second for tests
    maxRetryAttempts: 3
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (logger.error as jest.Mock).mockImplementation(() => {});
    registry = new ServiceRegistry();
    refreshService = new GoogleTokenRefreshService(registry, config);
  });

  it('should detect expiring tokens', async () => {
    const manager = createExpiringTokenManager('test-service', config.warningThreshold - 1);
    registry.register('test-service', manager);

    const warningEvents: string[] = [];
    refreshService.on(TokenManagerEvents.WARNING, serviceName => {
      warningEvents.push(serviceName);
    });

    await refreshService.start();
    refreshService.stop();

    expect(warningEvents).toContain('test-service');
  }, TEST_TIMEOUT);

  it('should handle multiple token managers', async () => {
    const services = ['service1', 'service2'].map(name => {
      const manager = createMockTokenManager(name);
      registry.register(name, manager);
      return { name, manager };
    });

    await refreshService.start();
    refreshService.stop();

    services.forEach(service => {
      // Since we're using Jest mocks, we need to check if validateToken was called
      expect(service.manager.validateToken).toHaveBeenCalled();
    });
  }, TEST_TIMEOUT);

  it('should refresh critically low tokens', async () => {
    const manager = createExpiringTokenManager('test-service', config.criticalThreshold - 1);
    registry.register('test-service', manager);

    const criticalEvents: string[] = [];
    const refreshEvents: string[] = [];

    refreshService.on(TokenManagerEvents.CRITICAL, serviceName => {
      criticalEvents.push(serviceName);
    });

    refreshService.on(TokenManagerEvents.REFRESH, serviceName => {
      refreshEvents.push(serviceName);
    });

    await refreshService.start();
    refreshService.stop();

    expect(criticalEvents).toContain('test-service');
    expect(refreshEvents).toContain('test-service');
  }, TEST_TIMEOUT);

  it('should handle refresh failures', async () => {
    const manager = createRefreshFailureTokenManager('test-service');
    registry.register('test-service', manager);

    const errorEvents: string[] = [];
    refreshService.on(TokenManagerEvents.ERROR, serviceName => {
      errorEvents.push(serviceName);
    });

    await refreshService.start();
    refreshService.stop();

    expect(errorEvents).toContain('test-service');
  }, TEST_TIMEOUT);

  it('should retry failed operations', async () => {
    const manager = createRefreshFailureTokenManager('test-service');
    registry.register('test-service', manager);

    await refreshService.start();
    refreshService.stop();

    // Since we're using Jest mocks, validateToken should be called maxRetryAttempts times
    expect(manager.validateToken).toHaveBeenCalledTimes(config.maxRetryAttempts);
  }, TEST_TIMEOUT);

  it('should respect max retry attempts', async () => {
    const manager = createRefreshFailureTokenManager('test-service');
    registry.register('test-service', manager);

    await refreshService.start();
    refreshService.stop();

    expect(manager.validateToken).toHaveBeenCalledTimes(config.maxRetryAttempts);
  }, TEST_TIMEOUT);
});