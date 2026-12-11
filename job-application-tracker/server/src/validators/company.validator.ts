import { z } from "zod";

export const createCompanySchema = z.object({
  name: z.string().min(1, "Company name is required"),
  website: z.string().url("Invalid URL format").optional().or(z.literal("")),
  industry: z.string().optional(),
  location: z.string().optional(),
  description: z.string().optional(),
});

export const updateCompanySchema = createCompanySchema.partial().strict();

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
