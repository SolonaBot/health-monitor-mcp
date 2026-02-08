import path from 'path';

export interface GoogleServiceConfig {
  name: string;
  tokenPath: string;
  oauthKeysPath: string;
  scope: string[];
}

const baseDir = process.env.TOKENS_BASE_DIR || path.join(process.cwd(), 'tokens');
const keysDir = process.env.KEYS_BASE_DIR || path.join(process.cwd(), 'keys');

export const googleServices: GoogleServiceConfig[] = [
  {
    name: 'drive',
    tokenPath: path.join(baseDir, 'google-drive-tokens.json'),
    oauthKeysPath: path.join(keysDir, 'google-drive-oauth.keys.json'),
    scope: ['https://www.googleapis.com/auth/drive']
  },
  {
    name: 'gmail',
    tokenPath: path.join(baseDir, 'google-gmail-tokens.json'),
    oauthKeysPath: path.join(keysDir, 'google-gmail-oauth.keys.json'),
    scope: ['https://www.googleapis.com/auth/gmail.modify']
  },
  {
    name: 'docs',
    tokenPath: path.join(baseDir, 'google-docs-tokens.json'),
    oauthKeysPath: path.join(keysDir, 'google-docs-oauth.keys.json'),
    scope: ['https://www.googleapis.com/auth/documents']
  },
  {
    name: 'sheets',
    tokenPath: path.join(baseDir, 'google-sheets-tokens.json'),
    oauthKeysPath: path.join(keysDir, 'google-sheets-oauth.keys.json'),
    scope: ['https://www.googleapis.com/auth/spreadsheets']
  },
  {
    name: 'calendar',
    tokenPath: path.join(baseDir, 'google-calendar-tokens.json'),
    oauthKeysPath: path.join(keysDir, 'google-calendar-oauth.keys.json'),
    scope: ['https://www.googleapis.com/auth/calendar']
  }
];

export const tokenRefreshConfig = {
  refreshInterval: 1800000, // 30 minutes
  warningThreshold: 3600000, // 1 hour
  criticalThreshold: 900000 // 15 minutes
};

export default {
  googleServices,
  tokenRefreshConfig
};