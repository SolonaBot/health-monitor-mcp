import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// List of Google Workspace MCPs we want to validate
const WORKSPACE_MCPS = [
  'gmail-mcp',
  'google-drive-mcp',
  'google-sheets-mcp',
  'github.com/pashpashpash/google-calendar-mcp'
];

async function validateConfigurations() {
  const results = {
    status: 'pending',
    checks: [],
    errors: []
  };

  try {
    // Read Roo's settings file
    const settingsPath = path.join(process.env.HOME, 'Library/Application Support/Code/User/globalStorage/rooveterinaryinc.roo-cline/settings/cline_mcp_settings.json');
    const settings = JSON.parse(await fs.readFile(settingsPath, 'utf8'));

    // Validate each Google Workspace MCP configuration
    for (const [serverName, config] of Object.entries(settings.mcpServers)) {
      // Skip non-Google Workspace MCPs
      if (!WORKSPACE_MCPS.includes(serverName)) {
        continue;
      }

      try {
        // Check required fields
        const requiredFields = ['command', 'args', 'autoApprove', 'alwaysAllow'];
        const missingFields = requiredFields.filter(field => !config[field]);
        
        if (missingFields.length > 0) {
          results.errors.push(`${serverName}: Missing required fields: ${missingFields.join(', ')}`);
          continue;
        }

        // Check file paths exist
        if (config.args) {
          for (const arg of config.args) {
            if (arg.startsWith('/')) {
              try {
                await fs.access(arg);
                results.checks.push(`${serverName}: Path exists: ${arg}`);
              } catch {
                results.errors.push(`${serverName}: Path not found: ${arg}`);
              }
            }
          }
        }

        // Check OAuth credentials
        if (config.env?.GOOGLE_APPLICATION_CREDENTIALS) {
          try {
            await fs.access(config.env.GOOGLE_APPLICATION_CREDENTIALS);
            results.checks.push(`${serverName}: OAuth credentials found`);
          } catch {
            results.errors.push(`${serverName}: OAuth credentials not found: ${config.env.GOOGLE_APPLICATION_CREDENTIALS}`);
          }
        } else {
          results.errors.push(`${serverName}: Missing OAuth credentials configuration`);
        }

        // Verify log directories
        if (config.cwd) {
          const logPath = path.join(config.cwd, 'logs');
          try {
            await fs.access(logPath);
            results.checks.push(`${serverName}: Log directory exists`);
          } catch {
            results.errors.push(`${serverName}: Log directory not found: ${logPath}`);
          }
        }

        // Check token management settings
        const tokenFields = ['TOKEN_AUTO_REFRESH', 'TOKEN_REFRESH_WINDOW', 'TOKEN_KEEP_ALIVE'];
        const missingToken = tokenFields.filter(field => !config.env?.[field]);
        if (missingToken.length > 0) {
          results.errors.push(`${serverName}: Missing token management settings: ${missingToken.join(', ')}`);
        }

      } catch (error) {
        results.errors.push(`${serverName}: Validation error: ${error.message}`);
      }
    }

    // Check for missing MCPs
    const configuredMCPs = Object.keys(settings.mcpServers);
    const missingMCPs = WORKSPACE_MCPS.filter(mcp => !configuredMCPs.includes(mcp));
    if (missingMCPs.length > 0) {
      results.errors.push(`Missing required MCPs: ${missingMCPs.join(', ')}`);
    }

    // Validate health monitoring configuration
    if (settings.healthMonitoring) {
      const healthFields = ['HEALTH_CHECK_INTERVAL', 'HEALTH_REPORT_PATH', 'ALERT_ON_CONSECUTIVE_FAILURES'];
      const missingHealth = healthFields.filter(field => !settings.healthMonitoring[field]);
      
      if (missingHealth.length > 0) {
        results.errors.push(`Health monitoring: Missing fields: ${missingHealth.join(', ')}`);
      } else {
        results.checks.push('Health monitoring configuration complete');
      }
    } else {
      results.errors.push('Health monitoring configuration missing');
    }

    // Set final status
    results.status = results.errors.length === 0 ? 'valid' : 'invalid';

  } catch (error) {
    results.status = 'error';
    results.errors.push(`Configuration validation failed: ${error.message}`);
  }

  // Save validation results
  const outputPath = path.join(__dirname, '../logs/validation.json');
  await fs.writeFile(outputPath, JSON.stringify(results, null, 2));

  return results;
}

// Run validation if called directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  validateConfigurations().then(results => {
    console.log(JSON.stringify(results, null, 2));
    process.exit(results.status === 'valid' ? 0 : 1);
  });
}

export default validateConfigurations;