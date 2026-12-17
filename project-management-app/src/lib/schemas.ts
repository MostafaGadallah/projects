import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(1, 'Full name is required')
      .min(2, 'Name must be at least 2 characters'),
    email: z
      .string()
      .min(1, 'Email address is required')
      .email('Please enter a valid email address'),
    password: z
      .string()
      .min(1, 'Password is required')
      .min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;

export const projectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name cannot exceed 50 characters'),
  key: z
    .string()
    .min(1, 'Project key is required')
    .min(2, 'Key must be at least 2 characters')
    .max(5, 'Key must be 5 characters or fewer')
    .regex(/^[A-Z0-9]+$/i, 'Key must be alphanumeric'),
  description: z.string().max(250, 'Description cannot exceed 250 characters'),
  category: z.string().min(1, 'Category is required'),
});

export type ProjectFormData = z.infer<typeof projectSchema>;

export const columnSchema = z.object({
  title: z
    .string()
    .min(1, 'Column title is required')
    .min(2, 'Title must be at least 2 characters')
    .max(40, 'Title cannot exceed 40 characters'),
});

export type ColumnFormData = z.infer<typeof columnSchema>;

export const taskSchema = z.object({
  title: z
    .string()
    .min(1, 'Task title is required')
    .min(2, 'Title must be at least 2 characters')
    .max(80, 'Task title cannot exceed 80 characters'),
  description: z.string(),
  columnId: z.string().min(1, 'Please select a column'),
  priority: z.enum(['urgent', 'high', 'medium', 'low']),
  dueDate: z
    .string()
    .refine((value) => value === '' || !Number.isNaN(Date.parse(value)), {
      message: 'Due date must be a real date',
    }),
  labels: z.string(),
});

export type TaskFormData = z.infer<typeof taskSchema>;
