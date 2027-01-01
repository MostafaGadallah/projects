import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

/**
 * Copying is not one call: navigator.clipboard is missing on a page served over
 * plain HTTP and its promise rejects when the browser refuses. The button used
 * to say "Copied" either way, so a reader who pasted got nothing.
 */
const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // The clipboard refused; try the older path below.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
};

interface CodeBlockProps {
  code: string;
  language?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const copiedOk = await copyText(code);
    if (!copiedOk) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: 'var(--bg-primary)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-sm)',
        padding: '14px 16px',
        fontSize: '0.8125rem',
        fontFamily: 'var(--font-mono)',
        overflowX: 'auto',
        color: '#e5e7eb',
      }}
    >
      <button
        onClick={handleCopy}
        style={{
          position: 'absolute',
          top: '8px',
          right: '8px',
          padding: '6px 8px',
          borderRadius: '4px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-color)',
          color: copied ? 'var(--success)' : 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '0.75rem',
        }}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{code}</pre>
    </div>
  );
};
