import { z } from 'zod';
import { validateResumeFile } from '../utils/file';

export const uploadFormSchema = z.object({
  resume: z
    // Null is allowed by the type so the form can be cleared with setValue; the
    // check below still rejects it, and the submit handler narrows it again.
    .custom<File | null>((val) => val instanceof File, {
      message: 'Resume PDF is required.',
    })
    .superRefine((file, ctx) => {
      if (!file) return;
      const result = validateResumeFile(file);
      if (!result.valid && result.error) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: result.error,
        });
      }
    }),
  jobDescription: z
    .string({ message: 'Job description is required.' })
    .trim()
    .min(10, 'Job description must be at least 10 characters.')
    .max(10000, 'Job description must not exceed 10,000 characters.'),
});

export type UploadFormData = z.infer<typeof uploadFormSchema>;
