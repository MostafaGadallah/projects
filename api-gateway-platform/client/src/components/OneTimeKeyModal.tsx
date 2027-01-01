import React, { useState } from 'react';
import { Modal } from './Modal';
import { AlertTriangle, Copy, Check, ShieldCheck } from 'lucide-react';

interface OneTimeKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  keyName: string;
  secretKey: string;
}

export const OneTimeKeyModal: React.FC<OneTimeKeyModalProps> = ({
  isOpen,
  onClose,
  keyName,
  secretKey,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(secretKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="API Key Generated">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--success)' }}>
          <ShieldCheck size={24} />
          <span style={{ fontWeight: 600, fontSize: '1rem' }}>
            "{keyName}" created successfully!
          </span>
        </div>

        <div
          style={{
            backgroundColor: 'var(--warning-bg)',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            color: 'var(--warning)',
            fontSize: '0.84rem',
          }}
        >
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Save this API key immediately!</strong>
            <p style={{ marginTop: '2px', opacity: 0.9 }}>
              For security reasons, this secret key will <strong>never be shown again</strong>. Store it safely in your environment variables.
            </p>
          </div>
        </div>

        <div>
          <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Secret API Key
          </span>
          <div
            style={{
              marginTop: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
            }}
          >
            <span
              className="code-font"
              style={{ flex: 1, fontSize: '0.875rem', color: '#60a5fa', wordBreak: 'break-all' }}
            >
              {secretKey}
            </span>
            <button
              onClick={handleCopy}
              className="btn btn-secondary btn-sm"
              style={{ flexShrink: 0, color: copied ? 'var(--success)' : 'inherit' }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied!' : 'Copy Key'}
            </button>
          </div>
        </div>

        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="btn btn-primary" style={{ width: '100%' }}>
            I Have Saved My Key
          </button>
        </div>
      </div>
    </Modal>
  );
};
