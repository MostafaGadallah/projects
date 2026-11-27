import React from 'react';
import type { LearningAreaItem } from '../../types/analysis.types';

interface Props {
  learningAreas: LearningAreaItem[];
}

export function LearningAreasSection({ learningAreas }: Props) {
  if (!learningAreas || learningAreas.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Suggested Learning Areas</h3>
        <p style={styles.emptyText}>No specific learning areas recommended.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Suggested Learning Areas</h3>
      <div style={styles.grid}>
        {learningAreas.map((item, index) => (
          <div key={index} style={styles.item}>
            <strong style={styles.topicTitle}>{item.topic}</strong>
            <p style={styles.reasonText}>{item.reason}</p>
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
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '0.75rem',
  },
  item: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
  },
  topicTitle: {
    fontSize: '0.95rem',
    color: '#0f172a',
    display: 'block',
    marginBottom: '0.25rem',
  },
  reasonText: {
    fontSize: '0.88rem',
    color: '#475569',
    margin: 0,
    lineHeight: '1.45',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#94a3b8',
    margin: 0,
  },
};
