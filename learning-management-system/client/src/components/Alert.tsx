import React from 'react';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';

interface AlertProps {
  type?: 'error' | 'success' | 'info';
  message: string;
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({ type = 'error', message, onClose }) => {
  const getStyles = () => {
    switch (type) {
      case 'success':
        return {
          bg: 'rgba(16, 185, 129, 0.15)',
          border: 'rgba(16, 185, 129, 0.3)',
          color: 'var(--accent-emerald)',
          icon: <CheckCircle size={18} />,
        };
      case 'info':
        return {
          bg: 'rgba(6, 182, 212, 0.15)',
          border: 'rgba(6, 182, 212, 0.3)',
          color: 'var(--accent-cyan)',
          icon: <Info size={18} />,
        };
      default:
        return {
          bg: 'rgba(244, 63, 94, 0.15)',
          border: 'rgba(244, 63, 94, 0.3)',
          color: 'var(--danger-text)',
          icon: <AlertCircle size={18} />,
        };
    }
  };

  const style = getStyles();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem 1rem',
        borderRadius: 'var(--radius-md)',
        background: style.bg,
        border: `1px solid ${style.border}`,
        color: style.color,
        fontSize: '0.9rem',
        marginBottom: '1rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {style.icon}
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="icon-btn"
          style={{ color: style.color, fontWeight: 'bold', width: 44, height: 44, flex: '0 0 auto' }}
        >
          &times;
        </button>
      )}
    </div>
  );
};
