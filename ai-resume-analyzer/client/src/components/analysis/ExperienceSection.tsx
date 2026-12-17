import React from 'react';
import type { ExperienceItem } from '../../types/analysis.types';

interface Props {
  experience: ExperienceItem[];
}

export function ExperienceSection({ experience }: Props) {
  if (!experience || experience.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Relevant Experience</h3>
        <p style={styles.emptyText}>No matching experience items parsed from the resume.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Relevant Experience</h3>
      <div style={styles.list}>
        {experience.map((item, index) => (
          <div key={index} style={styles.itemCard}>
            <div style={styles.roleHeader}>
              <span style={styles.roleTitle}>{item.title || 'Position'}</span>
              {item.company && <span style={styles.companyBadge}>{item.company}</span>}
            </div>
            <p style={styles.relevanceText}>{item.relevance}</p>
            {item.evidence && (
              <div style={styles.evidenceBox}>
                <strong>Resume Evidence:</strong> "{item.evidence}"
              </div>
            )}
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
    gap: '1rem',
  },
  itemCard: {
    backgroundColor: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '1rem',
  },
  roleHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  roleTitle: {
    fontWeight: '700',
    fontSize: '0.95rem',
    color: '#0f172a',
  },
  companyBadge: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#2563eb',
    backgroundColor: '#eff6ff',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
  },
  relevanceText: {
    fontSize: '0.9rem',
    color: '#334155',
    margin: '0 0 0.5rem 0',
    lineHeight: '1.5',
  },
  evidenceBox: {
    fontSize: '0.82rem',
    color: '#475569',
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    padding: '0.5rem 0.75rem',
    borderRadius: '6px',
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#64748b',
    margin: 0,
  },
};
