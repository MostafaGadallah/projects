import { describe, it, expect } from 'vitest';
import {
  loginSchema,
  registerSchema,
  projectSchema,
  columnSchema,
  taskSchema,
} from '../schemas';

describe('Zod Validation Schemas', () => {
  describe('loginSchema', () => {
    it('validates a correct email and password', () => {
      const valid = loginSchema.safeParse({
        email: 'alex@example.com',
        password: 'password123',
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid email format', () => {
      const result = loginSchema.safeParse({
        email: 'invalid-email',
        password: 'password123',
      });
      expect(result.success).toBe(false);
    });

    it('rejects short passwords under 6 characters', () => {
      const result = loginSchema.safeParse({
        email: 'alex@example.com',
        password: '123',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('registerSchema', () => {
    it('validates matching passwords', () => {
      const result = registerSchema.safeParse({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(result.success).toBe(true);
    });

    it('rejects mismatching confirmPassword', () => {
      const result = registerSchema.safeParse({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'password123',
        confirmPassword: 'differentpassword',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('projectSchema', () => {
    it('validates correct project metadata', () => {
      const result = projectSchema.safeParse({
        name: 'Mobile App Redesign',
        key: 'MOB',
        description: 'iOS and Android UI',
        category: 'Engineering',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('columnSchema', () => {
    it('validates column title', () => {
      const result = columnSchema.safeParse({ title: 'Ready for Review' });
      expect(result.success).toBe(true);
    });
  });

  describe('taskSchema', () => {
    it('validates task card payload', () => {
      const result = taskSchema.safeParse({
        title: 'Fix auth refresh token issue',
        description: 'Details here',
        columnId: 'col-1',
        priority: 'urgent',
        dueDate: '2026-09-25',
        labels: 'API, Security',
      });
      expect(result.success).toBe(true);
    });
  });
});

describe('task due date', () => {
  const baseTask = {
    title: 'Ship the board',
    description: '',
    columnId: 'column-1',
    priority: 'medium' as const,
    labels: '',
  };

  it('accepts an empty due date', () => {
    const result = taskSchema.safeParse({ ...baseTask, dueDate: '' });
    expect(result.success).toBe(true);
  });

  it('accepts a real date', () => {
    const result = taskSchema.safeParse({ ...baseTask, dueDate: '2026-12-20' });
    expect(result.success).toBe(true);
  });

  it('refuses a due date that is not a date', () => {
    const result = taskSchema.safeParse({ ...baseTask, dueDate: 'next friday' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Due date must be a real date');
    }
  });
});
