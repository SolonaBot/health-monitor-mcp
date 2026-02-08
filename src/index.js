import express from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import winston from 'winston';
import { exec } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import nodemailer from 'nodemailer';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure logger with more verbose format
const logger = winston.createLogger({
  level: 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.printf(({ level, message, timestamp, ...metadata }) => {
      const meta = Object.keys(metadata).length ? 
        '\n' + JSON.stringify(metadata, null, 2) : '';
      return `${timestamp} [${level}]: ${message}${meta}`;
    })
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/combined.log')
    }),
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/error.log'), 
      level: 'error' 
    })
  ]
});

const HEALTH_CHECK_INTERVAL = 24 * 60 * 60 * 1000;
const CONSECUTIVE_FAILURES_THRESHOLD = 3;

const app = express();
app.use(express.json());

async function loadMcpSettings() {
  const settingsPath = path.join(process.env.HOME || '/tmp', 'Library/Application Support/Code/User/globalStorage/rooveterinaryinc.roo-cline/settings/cline_mcp_settings.json');
  const content = await fs.readFile(settingsPath, 'utf8');
  return JSON.parse(content);
}

// Get the normalized server name (without github.com prefix)
function getNormalizedServerName(serverName) {
  if (serverName.includes('github.com')) {
    const parts = serverName.split('/');
    const lastPart = parts[parts.length - 1] === 'src' ? parts[parts.length - 2] : parts[parts.length - 1];
    return lastPart;
  }
  return serverName;
}

// Find server config by name or path
async function findServerConfig(serverName) {
  const settings = await loadMcpSettings();
  const normalizedSearchName = getNormalizedServerName(serverName).toLowerCase();
  
  // Direct match
  if (settings.mcpServers[serverName]) {
    return { name: serverName, ...settings.mcpServers[serverName] };
  }

  // Search by normalized name
  for (const [key, config] of Object.entries(settings.mcpServers)) {
    const normalizedKey = getNormalizedServerName(key).toLowerCase();
    if (normalizedKey === normalizedSearchName) {
      return { name: key, ...config };
    }
  }

  // Search by exec path
  for (const [key, config] of Object.entries(settings.mcpServers)) {
    if (config.args) {
      const lastArg = config.args[config.args.length - 1];
      if (lastArg && lastArg.toLowerCase().includes(normalizedSearchName)) {
        return { name: key, ...config };
      }
    }
  }

  throw new Error(`Server configuration not found for ${serverName}`);
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'djpistal1214@gmail.com',
    pass: 'zbuz rxed wiuf eaxl'
  }
});

async function getPm2ProcessList() {
  try {
    const { stdout } = await execAsync('pm2 jlist');
    return JSON.parse(stdout);
  } catch (error) {
    logger.error('Error getting PM2 process list', { error });
    return [];
  }
}

async function findMatchingProcess(serverConfig) {
  const processes = await getPm2ProcessList();
  
  logger.debug('Looking for process match', {
    serverName: serverConfig.name,
    normalizedName: getNormalizedServerName(serverConfig.name),
    execPath: serverConfig.args[serverConfig.args.length - 1],
    allProcesses: processes.map(p => ({
      name: p.name,
      status: p.pm2_env.status,
      path: p.pm2_env.pm_exec_path
    }))
  });

  // Try exact name match
  const exactMatch = processes.find(p => 
    p.name === serverConfig.name || 
    p.name === getNormalizedServerName(serverConfig.name)
  );
  if (exactMatch) {
    return exactMatch;
  }

  // Try path match
  const scriptPath = serverConfig.args[serverConfig.args.length - 1];
  const fullPath = path.isAbsolute(scriptPath) ? 
    scriptPath : 
    path.join(serverConfig.cwd || '', scriptPath);

  return processes.find(p => 
    p.pm2_env.pm_exec_path === fullPath ||
    p.pm2_env.pm_exec_path.endsWith(scriptPath)
  );
}

async function isProcessRunning(serverConfig) {
  try {
    logger.debug('Checking process status', { 
      server: serverConfig.name,
      config: {
        name: serverConfig.name,
        args: serverConfig.args,
        cwd: serverConfig.cwd
      }
    });

    const process = await findMatchingProcess(serverConfig);
    
    if (process) {
      logger.debug('Found matching PM2 process', {
        server: serverConfig.name,
        process: {
          name: process.name,
          status: process.pm2_env.status,
          pid: process.pid,
          path: process.pm2_env.pm_exec_path
        }
      });
      
      return process.pm2_env.status === 'online';
    }

    logger.debug('No matching PM2 process found', { server: serverConfig.name });

    // Fallback to ps check
    const scriptPath = serverConfig.args[serverConfig.args.length - 1];
    const fullPath = path.isAbsolute(scriptPath) ? 
      scriptPath : 
      path.join(serverConfig.cwd || '', scriptPath);

    const { stdout } = await execAsync(`ps aux | grep "${fullPath}" | grep -v grep`);
    
    const isRunning = stdout.trim().length > 0;
    logger.debug('Process status from ps', {
      server: serverConfig.name,
      scriptPath: fullPath,
      isRunning,
      psOutput: stdout.trim()
    });

    return isRunning;

  } catch (error) {
    if (error.code === 1) {
      logger.debug('No matching process found', { server: serverConfig.name });
      return false;
    }
    logger.error('Error checking process status', { 
      error,
      server: serverConfig.name
    });
    return false;
  }
}

async function checkServerHealth(serverConfig) {
  const healthLog = {
    timestamp: new Date().toISOString(),
    server: serverConfig.name,
    status: 'unknown',
    details: {}
  };

  try {
    logger.debug('Starting health check', { server: serverConfig.name });
    const isRunning = await isProcessRunning(serverConfig);
    const errorLogs = await getRecentErrors(serverConfig);
    
    healthLog.status = isRunning && errorLogs.length === 0 ? 'healthy' : 'unhealthy';
    healthLog.details = {
      isRunning,
      errors: errorLogs
    };

    logger.debug('Health check completed', {
      server: serverConfig.name,
      status: healthLog.status,
      details: healthLog.details
    });

  } catch (error) {
    healthLog.status = 'error';
    healthLog.details.error = error.message;
    logger.error('Health check failed', { server: serverConfig.name, error });
  }

  await saveHealthLog(serverConfig.name, healthLog);
  return healthLog;
}

async function getRecentErrors(serverConfig) {
  if (!serverConfig.cwd) {
    return [];
  }

  const logPath = path.join(serverConfig.cwd, 'logs', 'errors.log');
  try {
    const content = await fs.readFile(logPath, 'utf8');
    const lines = content.split('\n').filter(Boolean);
    const yesterday = Date.now() - HEALTH_CHECK_INTERVAL;
    return lines
      .filter(line => {
        try {
          const log = JSON.parse(line);
          return new Date(log.timestamp).getTime() > yesterday;
        } catch {
          return false;
        }
      });
  } catch {
    return [];
  }
}

async function saveHealthLog(serverName, log) {
  const logDir = path.join(process.env.HOME || '/tmp', '.config', serverName, 'health');
  await fs.mkdir(logDir, { recursive: true });
  
  const logPath = path.join(logDir, 'health.json');
  await fs.writeFile(logPath, JSON.stringify(log, null, 2));
  logger.info('Health log saved', { server: serverName, log });
}

app.post('/check_health', async (req, res) => {
  try {
    const { server_name } = req.body;
    if (!server_name) {
      throw new Error('server_name is required');
    }

    logger.debug('Received health check request', { server_name });
    const serverConfig = await findServerConfig(server_name);
    const result = await checkServerHealth(serverConfig);
    res.json(result);
  } catch (error) {
    logger.error('Health check request failed', { error });
    res.status(500).json({ 
      timestamp: new Date().toISOString(),
      server: req.body.server_name,
      status: 'error',
      details: { error: error.message }
    });
  }
});

app.post('/get_health_report', async (req, res) => {
  try {
    const { server_name } = req.body;
    if (!server_name) {
      throw new Error('server_name is required');
    }

    const logPath = path.join(process.env.HOME, '.config', server_name, 'health', 'health.json');
    const content = await fs.readFile(logPath, 'utf8');
    res.json(JSON.parse(content));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  logger.info(`Health monitor server started on port ${port}`);
});
