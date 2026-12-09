import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../utils/appError';

export const validateBody = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        const field = issue ? issue.path.join('.') : 'body';
        const msg = issue ? issue.message : 'Invalid request payload';
        const detailedMsg = field ? `${field}: ${msg}` : msg;
        return next(new ValidationError(detailedMsg, error.issues));
      }
      return next(error);
    }
  };
};

export const validateQuery = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Express 5 exposes req.query as a getter, so assigning to it throws.
      // Redefine the property with the parsed value instead.
      Object.defineProperty(req, 'query', {
        value: schema.parse(req.query),
        writable: true,
        configurable: true,
        enumerable: true,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        const field = issue ? issue.path.join('.') : 'query';
        const msg = issue ? issue.message : 'Invalid query parameters';
        const detailedMsg = field ? `${field}: ${msg}` : msg;
        return next(new ValidationError(detailedMsg, error.issues));
      }
      return next(error);
    }
  };
};

export const validateParams = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.params = schema.parse(req.params) as any;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        const field = issue ? issue.path.join('.') : 'params';
        const msg = issue ? issue.message : 'Invalid route parameters';
        const detailedMsg = field ? `${field}: ${msg}` : msg;
        return next(new ValidationError(detailedMsg, error.issues));
      }
      return next(error);
    }
  };
};
