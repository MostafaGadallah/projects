import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ErrorAlertProps {
  title?: string;
  message: string;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({ title = 'Error', message }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.75rem',
        padding: '1rem',
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '0.625rem',
        color: '#991b1b',
        marginBottom: '1rem',
      }}
    >
      <AlertCircle size={20} style={{ color: '#ef4444', flexShrink: 0, marginTop: '2px' }} />
      <div>
        {title && <h4 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.125rem' }}>{title}</h4>}
        <p style={{ fontSize: '0.875rem' }}>{message}</p>
      </div>
    </div>
  );
};
