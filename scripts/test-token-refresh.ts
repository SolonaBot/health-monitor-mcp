import { GoogleTokenRefreshService } from '../src/services/google-token-refresh-service';
import logger from '../src/utils/logger';
import path from 'path';

const services = [
  {
    name: 'calendar',
    tokenPath: path.join(process.cwd(), 'tokens/calendar-tokens.json'),
    oauthKeysPath: path.join(process.cwd(), 'keys/calendar-oauth.keys.json')
  },
  {
    name: 'drive',
    tokenPath: path.join(process.cwd(), 'tokens/drive-tokens.json'),
    oauthKeysPath: path.join(process.cwd(), 'keys/drive-oauth.keys.json')
  },
  {
    name: 'sheets',
    tokenPath: path.join(process.cwd(), 'tokens/sheets-tokens.json'),
    oauthKeysPath: path.join(process.cwd(), 'keys/sheets-oauth.keys.json')
  },
  {
    name: 'docs',
    tokenPath: path.join(process.cwd(), 'tokens/docs-tokens.json'),
    oauthKeysPath: path.join(process.cwd(), 'keys/docs-oauth.keys.json')
  }
];

async function main() {
  const refreshService = new GoogleTokenRefreshService({
    services,
    refreshInterval: 60000,      // Check every minute
    warningThreshold: 3600000,   // 1 hour
    criticalThreshold: 900000    // 15 minutes
  });

  // Set up event handlers
  refreshService.on('token.warning', (service: string, expiresIn: number) => {
    logger.warn(`Token for ${service} will expire in ${Math.round(expiresIn / 1000 / 60)} minutes`);
  });

  refreshService.on('token.critical', (service: string, expiresIn: number) => {
    logger.error(`Token for ${service} is critically close to expiry: ${Math.round(expiresIn / 1000 / 60)} minutes`);
  });

  refreshService.on('token.refresh', (service: string) => {
    logger.info(`Successfully refreshed token for ${service}`);
  });

  refreshService.on('token.error', (service: string, error: Error) => {
    logger.error(`Error refreshing token for ${service}:`, error);
  });

  try {
    logger.info('Starting token refresh service...');
    await refreshService.start();

    // Print initial status
    const status = await refreshService.getStatus();
    logger.info('Initial token status:', status);

    // Keep the process running
    process.on('SIGINT', async () => {
      logger.info('Stopping token refresh service...');
      refreshService.stop();
      process.exit(0);
    });

  } catch (error) {
    logger.error('Failed to start token refresh service:', error);
    process.exit(1);
  }
}

main().catch(error => {
  logger.error('Uncaught error:', error);
  process.exit(1);
});