import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('A valid email address is required');

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(120, 'Full name must be 120 characters or less'),
    email,
    // Eight characters minimum: this account can read every member record.
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(200, 'Password must be 200 characters or less'),
  })
  // No role field: a caller must not be able to mint an admin account.
  .strict();

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1, 'Password is required'),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
