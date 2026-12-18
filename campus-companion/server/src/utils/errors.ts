import { Prisma } from '@prisma/client';
import { CustomError } from '../middleware/errorHandler';

/** An error the handler turns into a status code and a message. */
export function httpError(statusCode: number, message: string): CustomError {
  const error: CustomError = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Turns the Prisma errors that come from user input into HTTP answers, and
 * rethrows anything else so a real failure is a 500 instead of a fake success.
 */
export function rethrowPrisma(error: unknown, duplicateMessage = 'That record already exists'): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw httpError(409, duplicateMessage);
    if (error.code === 'P2025') throw httpError(404, 'Record not found');
    if (error.code === 'P2003') throw httpError(400, 'A related record does not exist');
  }
  throw error;
}
