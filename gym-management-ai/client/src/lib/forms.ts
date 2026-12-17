import { ApiError } from './api';

/**
 * The API answers a failed validation with
 * { code: 'VALIDATION_ERROR', details: [{ field, message }] }.
 * Turning that into per-field messages keeps the form honest about what it got.
 */
export function serverFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  if (error.code !== 'VALIDATION_ERROR' || !Array.isArray(error.details)) return {};

  const fieldErrors: Record<string, string> = {};
  for (const detail of error.details as Array<{ field?: unknown; message?: unknown }>) {
    if (typeof detail?.field === 'string' && typeof detail?.message === 'string') {
      fieldErrors[detail.field] = detail.message;
    }
  }
  return fieldErrors;
}
