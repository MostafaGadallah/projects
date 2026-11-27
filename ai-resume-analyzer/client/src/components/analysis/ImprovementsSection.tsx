import React from 'react';
import type { ImprovementItem } from '../../types/analysis.types';

interface Props {
  improvements: ImprovementItem[];
}

export function ImprovementsSection({ improvements }: Props) {
  if (!improvements || improvements.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Resume Improvement Suggestions</h3>
        <p style={styles.emptyText}>No section improvements suggested.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Resume Improvement Suggestions</h3>
      <div style={styles.list}>
        {improvements.map((item, index) => (
          <div key={index} style={styles.item}>
            <span style={styles.sectionTag}>{item.section}</span>
            <p style={styles.suggestionText}>{item.suggestion}</p>
          </div>
        ))}
      </div>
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
  title: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 0,
    marginBottom: '1rem',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  item: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  sectionTag: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#4f46e5',
    backgroundColor: '#e0e7ff',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
    width: 'fit-content',
  },
  suggestionText: {
    fontSize: '0.9rem',
    color: '#334155',
    margin: 0,
    lineHeight: '1.5',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#94a3b8',
    margin: 0,
  },
};
