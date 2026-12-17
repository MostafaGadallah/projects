import { z } from 'zod';

const email = z.string().email('Invalid email address');
const password = z.string().min(6, 'Password must be at least 6 characters long');
const name = z.string().min(2, 'Name must be at least 2 characters long');
const phone = z.string().optional();

// Public signup creates customers and drivers only. Administrator accounts are
// made by an existing administrator through POST /api/admin/users.
export const registerSchema = z.object({
  email,
  password,
  name,
  phone,
  role: z
    .enum(['CUSTOMER', 'DRIVER'], {
      errorMap: () => ({
        message: 'Public signup creates customer and driver accounts only.',
      }),
    })
    .optional()
    .default('CUSTOMER'),
});

export const adminCreateUserSchema = z.object({
  email,
  password,
  name,
  phone,
  role: z.enum(['CUSTOMER', 'DRIVER', 'ADMIN']).default('CUSTOMER'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
