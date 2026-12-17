import React from 'react';
import type { MissingSkillItem } from '../../types/analysis.types';

interface Props {
  missingSkills: MissingSkillItem[];
}

export function MissingSkillsSection({ missingSkills }: Props) {
  if (!missingSkills || missingSkills.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Missing Skills & Gaps</h3>
        <p style={styles.emptyText}>No missing skills or major gaps were identified from the provided information.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Missing Skills & Gaps ({missingSkills.length})</h3>
      <div style={styles.list}>
        {missingSkills.map((item, index) => (
          <div key={index} style={styles.item}>
            <div style={styles.itemHeader}>
              <strong style={styles.skillTitle}>{item.skill}</strong>
              {item.importance && (
                <span
                  style={{
                    ...styles.importanceBadge,
                    backgroundColor:
                      item.importance === 'high'
                        ? '#fee2e2'
                        : item.importance === 'medium'
                        ? '#fef3c7'
                        : '#f1f5f9',
                    color:
                      item.importance === 'high'
                        ? '#991b1b'
                        : item.importance === 'medium'
                        ? '#92400e'
                        : '#475569',
                  }}
                >
                  {item.importance.toUpperCase()} Priority
                </span>
              )}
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
    border: '1px solid #fecaca',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
    marginBottom: '1.5rem',
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#991b1b',
    marginTop: 0,
    marginBottom: '1rem',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  item: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fee2e2',
    borderRadius: '8px',
    padding: '0.85rem 1rem',
  },
  itemHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.25rem',
  },
  skillTitle: {
    fontSize: '0.95rem',
    color: '#7f1d1d',
  },
  importanceBadge: {
    fontSize: '0.75rem',
    fontWeight: '700',
    padding: '0.15rem 0.5rem',
    borderRadius: '4px',
  },
  explanation: {
    fontSize: '0.88rem',
    color: '#991b1b',
    margin: 0,
    lineHeight: '1.45',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#64748b',
    margin: 0,
  },
};
