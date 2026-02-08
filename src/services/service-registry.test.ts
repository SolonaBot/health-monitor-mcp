import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { ServiceRegistry } from './service-registry';
import { createMockTokenManager } from '../test/mock-token-manager';
import { mockServices } from '../test/setup';
import { logger } from '../utils/logger';

jest.mock('../utils/logger');

describe('ServiceRegistry', () => {
  let registry: ServiceRegistry;

  beforeEach(() => {
    jest.clearAllMocks();
    registry = new ServiceRegistry();
  });

  it('should register and unregister services', () => {
    const manager = createMockTokenManager('test-service');
    registry.register('test-service', manager);
    
    const services = registry.getAll();
    expect(services).toHaveProperty('test-service');
    expect(services['test-service'].manager).toBe(manager);

    registry.unregister('test-service');
    expect(registry.getAll()).not.toHaveProperty('test-service');
  });

  it('should get all registered services', () => {
    mockServices.forEach(service => {
      const manager = createMockTokenManager(service.name);
      registry.register(service.name, manager);
    });

    const services = registry.getAll();
    expect(Object.keys(services)).toHaveLength(mockServices.length);
    mockServices.forEach(service => {
      expect(services).toHaveProperty(service.name);
    });
  });

  it('should update health check timestamps', () => {
    const manager = createMockTokenManager('test-service');
    registry.register('test-service', manager);

    const before = Date.now();
    registry.updateHealthCheck('test-service', true);
    const after = Date.now();

    const service = registry.getAll()['test-service'];
    expect(service.status.lastHealthCheck.getTime()).toBeGreaterThanOrEqual(before);
    expect(service.status.lastHealthCheck.getTime()).toBeLessThanOrEqual(after);
    expect(service.status.isHealthy).toBe(true);
  });

  it('should update refresh attempt timestamps', () => {
    const manager = createMockTokenManager('test-service');
    registry.register('test-service', manager);

    const before = Date.now();
    registry.updateRefreshAttempt('test-service', true);
    const after = Date.now();

    const service = registry.getAll()['test-service'];
    expect(service.lastRefreshAttempt).toBeGreaterThanOrEqual(before);
    expect(service.lastRefreshAttempt).toBeLessThanOrEqual(after);
    expect(service.lastRefreshSuccess).toBe(true);
  });

  it('should detect stale services', () => {
    mockServices.forEach(service => {
      const manager = createMockTokenManager(service.name);
      registry.register(service.name, manager);
    });

    // Set check timestamps to a stale value
    const staleTime = new Date(Date.now() - 3600000); // 1 hour ago
    const services = registry.getAll();
    Object.values(services).forEach(service => {
      service.status.lastHealthCheck = staleTime;
    });

    const staleServices = registry.getStaleServices(1800000); // 30 minutes threshold
    expect(staleServices).toHaveLength(mockServices.length);
    staleServices.forEach(service => {
      expect(service.lastHealthCheck).toEqual(staleTime);
    });
  });

  it('should detect unhealthy services', () => {
    mockServices.forEach(service => {
      const manager = createMockTokenManager(service.name);
      registry.register(service.name, manager);
      registry.updateHealthCheck(service.name, false);
    });

    const unhealthyServices = registry.getUnhealthyServices();
    expect(unhealthyServices).toHaveLength(mockServices.length);
    unhealthyServices.forEach(service => {
      expect(service.isHealthy).toBe(false);
    });
  });

  it('should clear registry', () => {
    mockServices.forEach(service => {
      const manager = createMockTokenManager(service.name);
      registry.register(service.name, manager);
    });

    expect(Object.keys(registry.getAll())).toHaveLength(mockServices.length);
    registry.clear();
    expect(Object.keys(registry.getAll())).toHaveLength(0);
  });

  it('should ignore updates for unknown services', () => {
    registry.updateHealthCheck('unknown-service', true);
    registry.updateRefreshAttempt('unknown-service', true);

    expect(Object.keys(registry.getAll())).toHaveLength(0);
  });
});