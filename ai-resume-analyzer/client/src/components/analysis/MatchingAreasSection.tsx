import React from 'react';
import type { MatchingAreaItem } from '../../types/analysis.types';

interface Props {
  matchingAreas: MatchingAreaItem[];
}

export function MatchingAreasSection({ matchingAreas }: Props) {
  if (!matchingAreas || matchingAreas.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Matching Alignment Areas</h3>
        <p style={styles.emptyText}>No explicit matching areas identified.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Matching Alignment Areas ({matchingAreas.length})</h3>
      <div style={styles.list}>
        {matchingAreas.map((item, index) => (
          <div key={index} style={styles.item}>
            <div style={styles.itemHeader}>
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#16a34a">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              <strong style={styles.areaTitle}>{item.area}</strong>
            </div>
            <p style={styles.explanation}>{item.explanation}</p>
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
    border: '1px solid #bbf7d0',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    marginBottom: '1.5rem',
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#15803d',
    marginTop: 0,
    marginBottom: '1rem',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  item: {
    backgroundColor: '#f0fdf4',
    border: '1px solid #dcfce7',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
  },
  itemHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.25rem',
  },
  areaTitle: {
    fontSize: '0.95rem',
    color: '#166534',
  },
  explanation: {
    fontSize: '0.88rem',
    color: '#15803d',
    margin: 0,
    lineHeight: '1.45',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#94a3b8',
    margin: 0,
  },
};
