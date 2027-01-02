import { z } from "zod";
import { UserRole } from "../types";

// One address is one account. Without this the same person could register
// twice by changing a capital, and signing in with the address as they typed it
// once was answered with "invalid email or password".
const email = z.string().trim().toLowerCase().email("Invalid email address");

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email,
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.nativeEnum(UserRole).optional().default(UserRole.CUSTOMER),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
