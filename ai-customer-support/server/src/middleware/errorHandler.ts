import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";
import { logger } from "../utils/logger";
import { env } from "../config/env";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  // Handle Zod Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      details: formattedErrors,
    });
  }

  // Handle Custom Application Errors
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(`AppError ${err.statusCode}: ${err.message}`, err);
    }
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Handle Syntax Errors (e.g. malformed JSON body)
  if (err instanceof SyntaxError && "status" in err && (err as any).status === 400) {
    return res.status(400).json({
      success: false,
      message: "Malformed JSON payload in request body",
      code: "BAD_REQUEST",
    });
  }

  // Unexpected Error Handling
  logger.error(`Unhandled Error: ${err.message}`, err.stack);

  const response: Record<string, any> = {
    success: false,
    message: env.NODE_ENV === "production" ? "Internal server error" : err.message,
    code: "INTERNAL_SERVER_ERROR",
  };

  if (env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  return res.status(500).json(response);
}
