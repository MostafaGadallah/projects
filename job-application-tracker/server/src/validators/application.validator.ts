import { z } from "zod";

export const applicationStatusEnum = z.enum([
  "SAVED",
  "APPLIED",
  "SCREENING",
  "INTERVIEW",
  "TECHNICAL",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
]);

export const createApplicationSchema = z.object({
  companyId: z.string().min(1, "Invalid company ID"),
  positionTitle: z.string().min(1, "Position title is required"),
  jobUrl: z.string().url("Invalid URL format").optional().or(z.literal("")),
  status: applicationStatusEnum.optional().default("SAVED"),
  location: z.string().optional(),
  employmentType: z.string().optional(),
  salary: z.string().optional(),
  appliedAt: z.string().optional(),
});

export const updateApplicationSchema = createApplicationSchema
  .partial()
  .omit({ companyId: true })
  .strict();

export const changeStatusSchema = z.object({
  status: applicationStatusEnum,
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
