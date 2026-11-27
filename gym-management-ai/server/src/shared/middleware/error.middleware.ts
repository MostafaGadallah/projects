import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/app-error.js';
import { sendError } from '../utils/response.js';
import { logger } from '../../infrastructure/logger/index.js';
import { isProduction } from '../../config/env.js';

/**
 * Global error handling middleware.
 * Must be registered AFTER all routes.
 *
 * Handles:
 * - AppError (operational errors with status codes)
 * - ZodError (validation failures)
 * - Unknown errors (500 Internal Server Error)
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Handle our custom AppError instances
  if (err instanceof AppError) {
    if (!err.isOperational) {
      // Non-operational errors are bugs — log them at error level
      logger.error(
        { err, code: err.code, statusCode: err.statusCode },
        'Non-operational error'
      );
    } else {
      logger.warn({ code: err.code, statusCode: err.statusCode, message: err.message }, 'Operational error');
    }

    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
      code: issue.code,
    }));

    logger.warn({ details }, 'Validation error');
    sendError(res, 422, 'VALIDATION_ERROR', 'Validation failed', details);
    return;
  }

  // Handle unknown/unexpected errors
  logger.error({ err }, 'Unhandled error');

  sendError(
    res,
    500,
    'INTERNAL_ERROR',
    isProduction() ? 'An unexpected error occurred' : err.message
  );
}
