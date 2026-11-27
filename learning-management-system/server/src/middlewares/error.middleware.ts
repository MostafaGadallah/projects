import { Request, Response, NextFunction } from 'express';
import { AppError, NotFoundError } from '../utils/appError';
import { sendError } from '../utils/response';
import { env } from '../config/env';

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  next(new NotFoundError(`Cannot ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    const details = 'details' in err ? (err as { details?: unknown }).details : undefined;
    return sendError(res, err.message, err.statusCode, err.errorCode, details);
  }

  // Handle Prisma / database errors gracefully
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as { code?: string; meta?: Record<string, unknown> };
    if (prismaError.code === 'P2002') {
      return sendError(res, 'A record with this unique value already exists', 409, 'UNIQUE_CONSTRAINT_VIOLATION');
    }
    if (prismaError.code === 'P2025') {
      return sendError(res, 'Record to update or delete was not found', 404, 'RECORD_NOT_FOUND');
    }
  }

  // Log unexpected internal errors server-side
  console.error('[UNHANDLED ERROR]', err);

  const message = env.NODE_ENV === 'production' ? 'An internal server error occurred' : err.message;
  return sendError(res, message, 500, 'INTERNAL_SERVER_ERROR');
};
