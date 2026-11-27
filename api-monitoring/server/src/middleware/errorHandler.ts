import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError, ValidationError } from '../utils/errors';
import { sendError } from '../utils/response';
import { env } from '../config/env';

export const errorHandler: ErrorRequestHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Handle AppError and custom subclasses
  if (err instanceof AppError) {
    const errors = err instanceof ValidationError ? err.errors : undefined;
    sendError(res, err.message, err.statusCode, errors);
    return;
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const formattedErrors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    sendError(res, 'Validation failed', 400, formattedErrors);
    return;
  }

  // Log unknown/internal errors
  console.error('Unhandled System Error:', err);

  const message =
    env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Something went wrong';

  sendError(res, message, 500);
};
