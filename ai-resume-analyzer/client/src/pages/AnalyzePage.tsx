import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { uploadFormSchema } from '../schemas/upload.schema';
import type { UploadFormData } from '../schemas/upload.schema';
import { validateResumeFile, formatFileSize } from '../utils/file';
import { uploadResume } from '../services/analysis.service';
import type { AnalysisResponseData } from '../types/analysis.types';
import { AnalysisDashboard } from '../components/analysis/AnalysisDashboard';

export function AnalyzePage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponseData | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<UploadFormData>({
    resolver: zodResolver(uploadFormSchema),
    mode: 'onChange',
  });

  const jobDescriptionValue = watch('jobDescription') || '';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setServerError(null);
    setAnalysisResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateResumeFile(file);
    if (!validation.valid) {
      setFileError(validation.error || 'Invalid file');
      setSelectedFile(null);
      setValue('resume', null, { shouldValidate: true });
      return;
    }

    setFileError(null);
    setSelectedFile(file);
    setValue('resume', file, { shouldValidate: true });
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setFileError(null);
    setServerError(null);
    setAnalysisResult(null);
    setValue('resume', null, { shouldValidate: true });
  };

  const handleResetAll = () => {
    setSelectedFile(null);
    setFileError(null);
    setServerError(null);
    setAnalysisResult(null);
    reset();
  };

  const onSubmit = async (data: UploadFormData) => {
    if (!data.resume) {
      setFileError('Resume PDF is required.');
      return;
    }

    setIsSubmitting(true);
    setServerError(null);
    setAnalysisResult(null);

    const response = await uploadResume(data.resume, data.jobDescription);

    setIsSubmitting(false);

    if (response.success && response.data) {
      setAnalysisResult(response.data);
    } else {
      setServerError(response.error?.message || 'Analysis failed. Please try again.');
    }
  };

  if (analysisResult) {
    return (
      <div style={styles.containerDashboard}>
        <AnalysisDashboard data={analysisResult} onReset={handleResetAll} />
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>AI Resume Analyzer</h1>
        <p style={styles.subtitle}>
          Upload your CV/Resume in PDF format and paste the job description for automated AI analysis.
        </p>
      </header>

      <main style={styles.card}>
        <form onSubmit={handleSubmit(onSubmit)} style={styles.form}>
          {/* Resume Upload Section */}
          <div style={styles.fieldGroup}>
            <span style={{ ...styles.label, display: 'block' }}>Resume / CV (PDF)</span>
            {!selectedFile ? (
              <div style={styles.dropzone}>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  id="resume-input"
                  style={styles.fileInput}
                  disabled={isSubmitting}
                />
                <label htmlFor="resume-input" style={styles.fileLabel}>
                  <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <span style={styles.dropzoneText}>
                    <strong>Click to select</strong> or drag and drop your PDF resume
                  </span>
                  <span style={styles.dropzoneSubtext}>PDF only, maximum 5 MB</span>
                </label>
              </div>
            ) : (
              <div style={styles.filePreview}>
                <div style={styles.fileInfo}>
                  <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#2563eb">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <div>
                    <div style={styles.fileName}>{selectedFile.name}</div>
                    <div style={styles.fileMeta}>
                      {formatFileSize(selectedFile.size)} • PDF
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  style={styles.removeButton}
                  disabled={isSubmitting}
                >
                  Remove
                </button>
              </div>
            )}
            {(fileError || errors.resume?.message) && (
              <p style={styles.errorText}>
                {fileError || (errors.resume?.message as string)}
              </p>
            )}
          </div>

          {/* Job Description Section */}
          <div style={styles.fieldGroup}>
            <div style={styles.labelRow}>
              <label htmlFor="analyzepage-jobDescription" style={styles.label}>Job Description</label>
              <span style={styles.charCounter}>
                {jobDescriptionValue.length} / 10,000 chars
              </span>
            </div>
            <textarea id="analyzepage-jobDescription"
              {...register('jobDescription')}
              placeholder="Paste the target job description here..."
              rows={6}
              style={styles.textarea}
              disabled={isSubmitting}
            />
            {errors.jobDescription?.message && (
              <p style={styles.errorText}>{errors.jobDescription.message}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!selectedFile || isSubmitting}
            style={{
              ...styles.submitButton,
              ...(!selectedFile || isSubmitting ? styles.submitButtonDisabled : {}),
            }}
          >
            {isSubmitting ? (
              <span style={styles.buttonLoadingContent}>
                <span style={styles.spinner}></span>
                Analyzing Resume with AI...
              </span>
            ) : (
              'Analyze Resume'
            )}
          </button>
        </form>

        {/* Loading Progress State */}
        {isSubmitting && (
          <div style={styles.loadingBanner}>
            <p style={styles.loadingText}>
              Extracting text from resume & evaluating skills against job requirements...
              This may take a few moments.
            </p>
          </div>
        )}

        {/* Server Error Alert */}
        {serverError && (
          <div style={styles.errorAlert}>
            <strong>Analysis Failed:</strong> {serverError}
          </div>
        )}
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '720px',
    margin: '0 auto',
    padding: '2rem 1rem',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#0f172a',
  },
  containerDashboard: {
    maxWidth: '960px',
    margin: '0 auto',
    padding: '2rem 1rem',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: '#0f172a',
  },
  header: {
    marginBottom: '2rem',
    textAlign: 'center',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '0.5rem',
  },
  subtitle: {
    fontSize: '1rem',
    color: '#64748b',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '2rem',
    boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
    border: '1px solid #e2e8f0',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  labelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: '#334155',
  },
  charCounter: {
    fontSize: '0.8rem',
    color: '#64748b',
  },
  dropzone: {
    position: 'relative',
    border: '2px dashed #cbd5e1',
    borderRadius: '8px',
    padding: '2rem 1rem',
    textAlign: 'center',
    backgroundColor: '#f8fafc',
    transition: 'border-color 0.2s ease',
  },
  fileInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0,
    cursor: 'pointer',
  },
  fileLabel: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
    pointerEvents: 'none',
    color: '#64748b',
  },
  dropzoneText: {
    fontSize: '0.95rem',
  },
  dropzoneSubtext: {
    fontSize: '0.8rem',
    color: '#64748b',
  },
  filePreview: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem',
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    borderRadius: '8px',
  },
  fileInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  fileName: {
    fontSize: '0.95rem',
    fontWeight: '600',
    color: '#1e3a8a',
  },
  fileMeta: {
    fontSize: '0.8rem',
    color: '#1d4ed8',
  },
  removeButton: {
    minHeight: 44,
    padding: '0.35rem 0.75rem',
    fontSize: '0.85rem',
    fontWeight: '500',
    color: '#b91c1c',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  textarea: {
    width: '100%',
    padding: '0.75rem',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '0.95rem',
    fontFamily: 'inherit',
    resize: 'vertical',
    boxSizing: 'border-box',
  },
  submitButton: {
    padding: '0.85rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    color: '#ffffff',
    backgroundColor: '#2563eb',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
  },
  submitButtonDisabled: {
    backgroundColor: '#64748b',
    cursor: 'not-allowed',
  },
  buttonLoadingContent: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid rgba(255, 255, 255, 0.3)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    display: 'inline-block',
    animation: 'spin 1s linear infinite',
  },
  loadingBanner: {
    marginTop: '1.25rem',
    padding: '1rem',
    borderRadius: '8px',
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    textAlign: 'center',
  },
  loadingText: {
    fontSize: '0.88rem',
    color: '#1e40af',
    margin: 0,
  },
  errorText: {
    fontSize: '0.85rem',
    color: '#b91c1c',
    margin: '0.25rem 0 0 0',
  },
  errorAlert: {
    marginTop: '1.5rem',
    padding: '1rem',
    borderRadius: '8px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    fontSize: '0.9rem',
  },
};
