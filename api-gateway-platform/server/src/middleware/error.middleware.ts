import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.code, err.details);
  }

  console.error('[Unhandled Error]:', err);

  return sendError(
    res,
    process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
    500,
    'INTERNAL_SERVER_ERROR'
  );
};
