import { env } from './env';

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  meta?: Record<string, unknown>;
}

function writeLog(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  if (env.NODE_ENV === 'test' && level !== 'error') {
    return;
  }

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta !== undefined ? { meta } : {}),
  };

  const serialized = JSON.stringify(entry);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>): void => {
    writeLog('info', message, meta);
  },
  warn: (message: string, meta?: Record<string, unknown>): void => {
    writeLog('warn', message, meta);
  },
  error: (message: string, meta?: Record<string, unknown>): void => {
    writeLog('error', message, meta);
  },
  debug: (message: string, meta?: Record<string, unknown>): void => {
    writeLog('debug', message, meta);
  },
};
