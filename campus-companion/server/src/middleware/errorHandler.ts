import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { config } from '../config/env';

export interface CustomError extends Error {
  statusCode?: number;
  errors?: Record<string, string[]>;
}

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    const formattedErrors: Record<string, string[]> = {};
    err.issues.forEach((issue) => {
      const path = issue.path.join('.') || 'body';
      if (!formattedErrors[path]) {
        formattedErrors[path] = [];
      }
      formattedErrors[path].push(issue.message);
    });

    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
    return;
  }

  const statusCode: number = err.statusCode || 500;
  // A 500 is our bug: log it, and never hand the internals to the client.
  const message =
    statusCode >= 500 && !config.isDevelopment ? 'Internal Server Error' : err.message || 'Internal Server Error';

  if (statusCode >= 500) {
    console.error('[Error Middleware]:', err.message || err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
}
