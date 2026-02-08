import { config } from 'dotenv';
import path from 'path';
import { promises as fs } from 'fs';

// Load environment variables from .env file
config();

// Validate required environment variables
const requiredEnvVars = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_PROJECT_ID'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.warn(`Warning: ${envVar} environment variable is not set`);
  }
}

// Create test directories
export const TEST_DIRS = {
  tokens: path.join(__dirname, '../../test/integration/tokens'),
  keys: path.join(__dirname, '../../test/integration/keys')
};

// Ensure test directories exist
export async function setupTestDirectories(): Promise<void> {
  for (const dir of Object.values(TEST_DIRS)) {
    await fs.mkdir(dir, { recursive: true });
  }
}

// Clean up test directories
export async function cleanupTestDirectories(): Promise<void> {
  for (const dir of Object.values(TEST_DIRS)) {
    try {
      await fs.rm(dir, { recursive: true, force: true });
    } catch (error) {
      // Ignore errors if directories don't exist
    }
  }
}

// Create OAuth keys for test
export async function createTestOAuthKeys(): Promise<void> {
  const oauthKeys = {
    web: {
      client_id: process.env.GOOGLE_CLIENT_ID,
      project_id: process.env.GOOGLE_PROJECT_ID,
      auth_uri: 'https://accounts.google.com/o/oauth2/auth',
      token_uri: 'https://oauth2.googleapis.com/token',
      auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uris: ['http://localhost:3000/oauth2callback']
    }
  };

  const services = ['calendar', 'drive', 'sheets', 'docs'];
  for (const service of services) {
    const keyPath = path.join(TEST_DIRS.keys, `${service}-oauth.keys.json`);
    await fs.writeFile(keyPath, JSON.stringify(oauthKeys, null, 2));
  }
}

// Global setup
export async function setup(): Promise<void> {
  await setupTestDirectories();
  await createTestOAuthKeys();
}

// Global teardown
export async function teardown(): Promise<void> {
  await cleanupTestDirectories();
}

// Run setup before tests
setup().catch(error => {
  console.error('Integration test setup failed:', error);
  process.exit(1);
});