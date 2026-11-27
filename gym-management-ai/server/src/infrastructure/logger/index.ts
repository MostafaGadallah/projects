import pino from 'pino';
import { getEnv, isDevelopment, isTest } from '../../config/env.js';

function createLogger(): pino.Logger {
  const env = getEnv();

  if (isTest()) {
    // Silent logger during tests to avoid noisy output
    return pino({ level: 'silent' });
  }

  const options: pino.LoggerOptions = {
    level: env.LOG_LEVEL,
    // Redact sensitive fields from logs
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'password',
        'passwordHash',
        'token',
        'refreshToken',
        'accessToken',
        'apiKey',
        'secret',
      ],
      censor: '[REDACTED]',
    },
    // Add timestamp in ISO format
    timestamp: pino.stdTimeFunctions.isoTime,
    // Base context for every log line
    base: {
      service: 'gym-management-api',
      env: env.NODE_ENV,
    },
  };

  // In development, use pino-pretty for human-readable output
  if (isDevelopment()) {
    return pino({
      ...options,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss.l',
          ignore: 'pid,hostname,service,env',
          singleLine: false,
        },
      },
    });
  }

  // In production, use structured JSON output
  return pino(options);
}

export const logger = createLogger();

/**
 * Creates a child logger with additional context.
 * Use this to attach module/request-specific context.
 */
export function createChildLogger(bindings: pino.Bindings): pino.Logger {
  return logger.child(bindings);
}
