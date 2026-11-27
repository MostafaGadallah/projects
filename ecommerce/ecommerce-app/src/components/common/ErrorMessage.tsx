import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  title = 'An error occurred',
  message,
  onRetry,
}) => {
  return (
    <div
      style={{
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        border: '1px solid rgba(239, 68, 68, 0.3)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.5rem',
        margin: '1.5rem 0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '0.75rem',
      }}
    >
      <AlertCircle style={{ width: '2.5rem', height: '2.5rem', color: 'var(--color-danger)' }} />
      <div>
        <h4 style={{ color: 'var(--color-danger)', fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem' }}>
          {title}
        </h4>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-secondary" style={{ marginTop: '0.5rem' }}>
          <RefreshCw style={{ width: '1rem', height: '1rem' }} /> Try Again
        </button>
      )}
    </div>
  );
};
