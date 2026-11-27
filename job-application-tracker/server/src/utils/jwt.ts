import jwt, { Secret } from "jsonwebtoken";
import { JwtPayload } from "../types/express";
import { AppError } from "./appError";

const JWT_SECRET: Secret = process.env.JWT_SECRET || "fallback_secret_for_dev_only";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as any,
  });
}

export function verifyToken(token: string): JwtPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch (error) {
    throw AppError.unauthorized("Invalid or expired authentication token");
  }
}
