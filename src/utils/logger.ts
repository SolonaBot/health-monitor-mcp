type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'none';

let currentLogLevel: LogLevel = 'info';

export const logger = {
  info: (message: string, ...args: any[]) => {
    if (currentLogLevel !== 'none') {
      console.log(`[INFO] ${message}`, ...args);
    }
  },
  
  warn: (message: string, ...args: any[]) => {
    if (currentLogLevel !== 'none') {
      console.warn(`[WARN] ${message}`, ...args);
    }
  },
  
  error: (message: string, ...args: any[]) => {
    if (currentLogLevel !== 'none') {
      console.error(`[ERROR] ${message}`, ...args);
    }
  },
  
  debug: (message: string, ...args: any[]) => {
    if (currentLogLevel === 'debug') {
      console.debug(`[DEBUG] ${message}`, ...args);
    }
  }
};

export const initLogger = (level: LogLevel = 'info'): void => {
  currentLogLevel = level;
};