import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { HealthCheckService } from './health-check-service';
import { ServiceRegistry } from './service-registry';
import { NotificationService } from './notification-service';
import { TokenManagerEvents } from '../constants/token-events';
import { createMockTokenManager } from '../test/mock-token-manager';
import { mockServices } from '../test/setup';
import { logger } from '../utils/logger';

jest.mock('../utils/logger');
jest.mock('./notification-service');

describe('HealthCheckService', () => {
  let healthCheckService: HealthCheckService;
  let registry: ServiceRegistry;
  let notificationService: jest.Mocked<NotificationService>;

  beforeEach(() => {
    jest.clearAllMocks();
    (logger.error as jest.Mock).mockImplementation(() => {});
    registry = new ServiceRegistry();
    notificationService = {
      sendHealthAlert: jest.fn().mockImplementation(() => Promise.resolve(true))
    } as unknown as jest.Mocked<NotificationService>;
    healthCheckService = new HealthCheckService(registry, notificationService);
  });

  it('should perform health checks successfully', async () => {
    mockServices.forEach(service => {
      const tokenManager = createMockTokenManager(service.name);
      registry.register(service.name, tokenManager);
    });

    await healthCheckService.start(100);

    const status = await healthCheckService.getStatus();
    mockServices.forEach(service => {
      expect((status as Record<string, any>)[service.name]).toBeDefined();
      expect((status as Record<string, any>)[service.name].isHealthy).toBe(true);
      expect((status as Record<string, any>)[service.name].lastHealthCheck).toBeDefined();
    });

    healthCheckService.stop();
  });

  it('should handle failed health checks', async () => {
    mockServices.forEach(service => {
      const tokenManager = createMockTokenManager(service.name);
      jest.spyOn(tokenManager, 'validateToken').mockResolvedValue({
        isValid: false,
        error: new Error('Test failure')
      });
      registry.register(service.name, tokenManager);
    });

    const errorEvents: string[] = [];
    healthCheckService.on(TokenManagerEvents.ERROR, serviceName => {
      errorEvents.push(serviceName);
    });

    await healthCheckService.start(100);
    const status = await healthCheckService.getStatus();

    mockServices.forEach(service => {
      expect((status as Record<string, any>)[service.name]).toBeDefined();
      expect((status as Record<string, any>)[service.name].isHealthy).toBe(false);
      expect((status as Record<string, any>)[service.name].lastHealthCheck).toBeDefined();
      expect((status as Record<string, any>)[service.name].error).toBeDefined();
    });

    healthCheckService.stop();
  });

  it('should detect token expiration', async () => {
    const tokenManager = createMockTokenManager('test-service');
    jest.spyOn(tokenManager, 'validateToken').mockResolvedValue({
      isValid: false,
      expiresIn: 300000
    });
    registry.register('test-service', tokenManager);

    const warningEvents: string[] = [];
    healthCheckService.on(TokenManagerEvents.WARNING, serviceName => {
      warningEvents.push(serviceName);
    });

    await healthCheckService.start(100);
    expect(warningEvents).toContain('test-service');

    healthCheckService.stop();
  });

  it('should handle refresh token failures', async () => {
    const expectedError = 'Refresh failed';
    const tokenManager = createMockTokenManager('test-service');
    jest.spyOn(tokenManager, 'validateToken').mockRejectedValue(
      new Error(expectedError)
    );
    registry.register('test-service', tokenManager);

    const errorEvents: string[] = [];
    healthCheckService.on(TokenManagerEvents.ERROR, serviceName => {
      errorEvents.push(serviceName);
    });

    await healthCheckService.checkService('test-service');
    const status = await healthCheckService.getStatus() as Record<string, any>;

    expect(status['test-service'].error).toBeDefined();
    expect(status['test-service'].error).toBe(expectedError);
    expect(errorEvents).toContain('test-service');
  });

  it('should update check timestamps', async () => {
    const tokenManager = createMockTokenManager('test-service');
    registry.register('test-service', tokenManager);

    const before = Date.now();
    await healthCheckService.start(100);
    const after = Date.now();

    const status = await healthCheckService.getStatus() as Record<string, any>;
    expect(new Date(status['test-service'].lastHealthCheck).getTime())
      .toBeGreaterThanOrEqual(before);
    expect(new Date(status['test-service'].lastHealthCheck).getTime())
      .toBeLessThanOrEqual(after);

    healthCheckService.stop();
  });

  it('should ignore unknown services', async () => {
    // Don't register any services
    const status = await healthCheckService.getStatus();
    expect(Object.keys(status as Record<string, any>)).toHaveLength(0);
  });
});