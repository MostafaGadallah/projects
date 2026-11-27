import {
  ALLOWED_RESUME_MIME_TYPE,
  ALLOWED_RESUME_EXTENSION,
  MAX_RESUME_SIZE_BYTES,
  MAX_RESUME_SIZE_MB,
} from '../constants/file';

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validateResumeFile(file: File | null | undefined): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'Resume PDF is required.' };
  }

  // Check file extension
  const fileName = file.name.toLowerCase();
  if (!fileName.endsWith(ALLOWED_RESUME_EXTENSION)) {
    return { valid: false, error: 'Only PDF files (.pdf) are supported.' };
  }

  // Check MIME type if browser provides it
  if (file.type && file.type !== ALLOWED_RESUME_MIME_TYPE) {
    return { valid: false, error: 'Only PDF files are supported.' };
  }

  // Check size limit
  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size must be less than ${MAX_RESUME_SIZE_MB} MB.`,
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
