import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { ValidationError } from '../errors/app-error.js';

/**
 * Creates validation middleware for a specific request property.
 *
 * Usage:
 *   router.post('/users', validate(createUserSchema, 'body'), controller.create);
 *   router.get('/users/:id', validate(paramsSchema, 'params'), controller.getById);
 */
export function validate(
  schema: ZodSchema,
  source: 'body' | 'query' | 'params' = 'body'
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      }));

      throw new ValidationError('Validation failed', details);
    }

    // Replace the request property with the parsed (and potentially transformed) data
    (req as any)[source] = result.data;
    next();
  };
}
