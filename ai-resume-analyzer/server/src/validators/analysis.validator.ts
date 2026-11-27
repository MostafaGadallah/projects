import { z } from 'zod';
import { ApiError } from '../utils/apiError';

export const jobDescriptionSchema = z
  .string({ message: 'Job description is required.' })
  .trim()
  .min(10, 'Job description must be at least 10 characters long.')
  .max(10000, 'Job description must not exceed 10,000 characters.');

export function validateAnalysisInput(
  file: Express.Multer.File | undefined,
  jobDescription: unknown
): { file: Express.Multer.File; jobDescription: string } {
  if (!file) {
    throw new ApiError(400, 'MISSING_FILE', 'Resume file is required.');
  }

  const parsedJobDescription = jobDescriptionSchema.safeParse(jobDescription);
  if (!parsedJobDescription.success) {
    const firstIssue = parsedJobDescription.error.issues[0];
    throw new ApiError(
      400,
      'INVALID_JOB_DESCRIPTION',
      firstIssue?.message || 'Invalid job description provided.'
    );
  }

  return {
    file,
    jobDescription: parsedJobDescription.data,
  };
}
