import { z } from 'zod';

// One address is one account. Without this the same person could register
// twice by changing a capital, and signing in with the address as they typed it
// once was answered with "invalid email or password".
const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .email('Invalid email format');

export const registerValidationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email,
  password: z.string().min(6, 'Password must be at least 6 characters'),
  university: z.string().optional(),
  major: z.string().optional(),
  yearOfStudy: z.number().int().min(1).max(7).optional(),
});

export const loginValidationSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerValidationSchema>;
export type LoginInput = z.infer<typeof loginValidationSchema>;
