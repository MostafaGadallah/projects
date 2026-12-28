import { z } from "zod";

// A date the server can actually store. The services hand these strings to
// `new Date()`, and an unreadable one became an Invalid Date that Prisma
// answered with a 500, so the shape is checked here and answered with a 400.
const isStorableDate = (value: string): boolean => !Number.isNaN(Date.parse(value));

export const requiredDate = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .refine(isStorableDate, `${label} must be a real date, like 2026-03-14T09:30:00.000Z`);

export const optionalDate = (label: string) =>
  z
    .string()
    .optional()
    .refine((value) => value === undefined || isStorableDate(value), `${label} must be a real date, like 2026-03-14`);
