# Health Monitor MCP

A health monitoring service for Google MCPs with automated token refresh management.

## Features

- Automated token refresh for Google services (Calendar, Drive, Sheets, Docs)
- Health monitoring of services
- Proactive token expiration warnings
- Email and Slack notifications
- Integration with MCP ecosystem

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create configuration files:
- Create `.env` file with your Google OAuth credentials:
```env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_PROJECT_ID=your_project_id

# Optional notification settings
NOTIFICATION_EMAIL_TO=alerts@yourdomain.com
NOTIFICATION_EMAIL_FROM=monitor@yourdomain.com
SLACK_WEBHOOK_URL=your_slack_webhook_url
```

3. Create directory structure:
```bash
mkdir -p tokens keys
```

4. Add your Google OAuth key files to the `keys` directory:
```
keys/
  calendar-oauth.keys.json
  drive-oauth.keys.json
  sheets-oauth.keys.json
  docs-oauth.keys.json
```

5. Add your service tokens to the `tokens` directory:
```
tokens/
  calendar-tokens.json
  drive-tokens.json
  sheets-tokens.json
  docs-tokens.json
```

## Usage

### Start the Monitor Service

```bash
npm start
```

### Test Token Refresh

Run the token refresh test script:
```bash
npm run token:refresh
```

### Run Tests

Unit tests:
```bash
npm test
```

Integration tests:
```bash
npm run test:integration
```

## API Endpoints

### GET /health
Get health status of all services and tokens.

Response:
```json
{
  "isRunning": true,
  "tokens": {
    "calendar": {
      "isValid": true,
      "expiresIn": 3600000
    },
    "drive": {
      "isValid": true,
      "expiresIn": 7200000
    }
    // ... other services
  },
  "services": {
    // Service health status
  }
}
```

## Token Management

The service automatically:
- Monitors token expiration for all Google services
- Refreshes tokens before they expire
- Emits warnings when tokens are close to expiration
- Handles token refresh errors gracefully
- Maintains token health status

### Events

- `token.warning` - Emitted when a token is close to expiration
- `token.critical` - Emitted when a token is critically close to expiration
- `token.refresh` - Emitted when a token is successfully refreshed
- `token.error` - Emitted when there's an error refreshing a token

## Development

### Project Structure

```
src/
  ├── api/            # API endpoints
  ├── services/       # Core services
  ├── token/         # Token management
  ├── types/         # TypeScript types
  ├── utils/         # Utilities
  └── test/          # Test utilities
```

### Adding New Services

1. Add service configuration in `src/config/google-services.ts`
2. Add OAuth keys and tokens in respective directories
3. Update typings if needed
4. Add service-specific health checks if required

## Troubleshooting

### Token Refresh Issues

1. Check OAuth credentials in `.env`
2. Verify OAuth key files in `keys/` directory
3. Check token files in `tokens/` directory
4. Review logs for specific error messages
5. Run token refresh test script for diagnostics

### Health Check Issues

1. Verify service endpoints are accessible
2. Check service credentials
3. Review notification settings
4. Check logs for connection errors

## License

ISC