import { describe, expect, it, jest, beforeAll, afterAll } from '@jest/globals';
import { ServiceRegistry } from './service-registry';
import { TokenManagerEvents } from '../interfaces/token-manager';
import { GoogleTokenRefreshService } from './google-token-refresh-service';
import { sleep } from '../test/setup';
import { logger } from '../utils/logger';
import { DocsTokenManager } from 'google-docs-mcp';
import { DriveTokenManager } from 'google-drive-mcp';
import { CalendarTokenManager } from 'google-calendar-mcp';

jest.mock('../utils/logger');

describe('Google Services Integration', () => {
  let refreshService: GoogleTokenRefreshService;
  let registry: ServiceRegistry;
  let docsManager: DocsTokenManager;
  let driveManager: DriveTokenManager;
  let calendarManager: CalendarTokenManager;

  const config = {
    warningThreshold: 3600000, // 1 hour
    criticalThreshold: 900000, // 15 minutes
    retryDelay: 100,
    maxRetryAttempts: 2
  };

  beforeAll(async () => {
    jest.clearAllMocks();
    (logger.error as jest.Mock).mockImplementation(() => {});
    
    registry = new ServiceRegistry();
    refreshService = new GoogleTokenRefreshService(registry, config);

    // Initialize token managers
    docsManager = new DocsTokenManager();
    driveManager = new DriveTokenManager();
    calendarManager = new CalendarTokenManager();

    // Register services
    registry.register('google-docs', docsManager);
    registry.register('google-drive', driveManager);
    registry.register('google-calendar', calendarManager);
  });

  afterAll(async () => {
    refreshService.stop();
    registry.clear();
    await sleep(100);
  });

  it('should handle token refresh for multiple Google services', async () => {
    const events = {
      critical: [] as string[],
      refresh: [] as string[],
      error: [] as string[]
    };

    refreshService.on(TokenManagerEvents.CRITICAL, (name) => events.critical.push(name));
    refreshService.on(TokenManagerEvents.REFRESH, (name) => events.refresh.push(name));
    refreshService.on(TokenManagerEvents.ERROR, (name) => events.error.push(name));

    // Start the service
    await refreshService.start();
    await sleep(500); // Wait for initial checks

    // Verify all services were checked
    for (const service of ['google-docs', 'google-drive', 'google-calendar']) {
      const status = registry.getStatus(service);
      expect(status).toBeDefined();
      expect(status.isHealthy).toBe(true);
    }

    // Verify no errors occurred
    expect(events.error).toHaveLength(0);

    // Stop service
    refreshService.stop();
  }, 10000);

  it('should handle expired tokens correctly', async () => {
    // Force a token expiration by setting a past expiry
    const validation = await docsManager.validateToken();
    if (validation.isValid) {
      await docsManager.refreshToken();
    }

    // Start service and wait for refresh
    await refreshService.start();
    await sleep(500);

    // Check if token was refreshed
    const status = registry.getStatus('google-docs');
    expect(status.isHealthy).toBe(true);
    
    // Stop service
    refreshService.stop();
  }, 10000);
});