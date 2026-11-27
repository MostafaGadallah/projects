import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
  // Handle Custom Application Errors
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.errorCode, err.details);
    return;
  }

  // Handle Zod Validation Errors
  if (err instanceof ZodError) {
    const issues = (err as any).issues || (err as any).errors || [];
    const formattedErrors = issues.map((e: any) => ({
      field: Array.isArray(e.path) ? e.path.join('.') : String(e.path || ''),
      message: e.message,
    }));
    sendError(res, 'Validation error', 422, 'VALIDATION_ERROR', formattedErrors);
    return;
  }

  // Handle Syntax Error (JSON parsing)
  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, 'Invalid JSON payload format', 400, 'INVALID_JSON');
    return;
  }

  // Default Internal Error
  console.error('[Unhandled Error]:', err);
  sendError(res, 'Internal server error', 500, 'INTERNAL_SERVER_ERROR');
};

export const notFoundHandler = (req: Request, res: Response): void => {
  sendError(res, `Route ${req.method} ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND');
};
