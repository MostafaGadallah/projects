import { z } from 'zod';

/**
 * Roles and submission statuses.
 *
 * They are stored as plain string columns instead of PostgreSQL enums so the
 * schema runs on SQLite with no database server. The allowed values live here
 * and nowhere else: to go back to native enums, replace this module with the
 * Prisma enums and change the two columns in the schema.
 */
export const Role = {
  STUDENT: 'STUDENT',
  INSTRUCTOR: 'INSTRUCTOR',
  ADMIN: 'ADMIN',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ROLES = Object.values(Role);

export const roleSchema = z.enum(['STUDENT', 'INSTRUCTOR', 'ADMIN']);

export const SubmissionStatus = {
  PENDING: 'PENDING',
  SUBMITTED: 'SUBMITTED',
  GRADED: 'GRADED',
} as const;

export type SubmissionStatus = (typeof SubmissionStatus)[keyof typeof SubmissionStatus];

export const SUBMISSION_STATUSES = Object.values(SubmissionStatus);

export const submissionStatusSchema = z.enum(['PENDING', 'SUBMITTED', 'GRADED']);
