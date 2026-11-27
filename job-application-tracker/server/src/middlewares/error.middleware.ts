import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError";
import { ZodError } from "zod";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        message: err.message,
        statusCode: err.statusCode,
        details: err.details,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        message: "Validation Error",
        statusCode: 400,
        details: err.issues.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      },
    });
    return;
  }

  if ("code" in err && (err as any).code === "P2002") {
    res.status(409).json({
      success: false,
      error: {
        message: "Resource with unique constraint already exists",
        statusCode: 409,
      },
    });
    return;
  }

  if ("code" in err && (err as any).code === "P2025") {
    res.status(404).json({
      success: false,
      error: {
        message: "Requested resource not found",
        statusCode: 404,
      },
    });
    return;
  }

  console.error("Unhandled Server Error:", err);

  const isProduction = process.env.NODE_ENV === "production";
  res.status(500).json({
    success: false,
    error: {
      message: isProduction ? "Internal server error" : err.message || "Internal server error",
      statusCode: 500,
    },
  });
}
