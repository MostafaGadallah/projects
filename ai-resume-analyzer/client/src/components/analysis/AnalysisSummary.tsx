import React from 'react';

interface Props {
  summary: string;
}

export function AnalysisSummary({ summary }: Props) {
  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#2563eb">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h3 style={styles.title}>Executive Summary</h3>
        <span style={styles.tag}>AI-Generated Analysis</span>
      </div>
      <p style={styles.text}>{summary || 'No summary available.'}</p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '1.5rem',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    marginBottom: '1.5rem',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#1e293b',
    margin: 0,
  },
  tag: {
    marginLeft: 'auto',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#2563eb',
    backgroundColor: '#eff6ff',
    padding: '0.2rem 0.6rem',
    borderRadius: '100px',
  },
  text: {
    fontSize: '0.95rem',
    color: '#334155',
    lineHeight: '1.6',
    margin: 0,
  },
};
