import React from 'react';
import type { SkillItem } from '../../types/analysis.types';

interface Props {
  skills: SkillItem[];
}

export function SkillsSection({ skills }: Props) {
  if (!skills || skills.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Extracted Skills</h3>
        <p style={styles.emptyText}>No explicit skill tags identified from the provided information.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Extracted Skills ({skills.length})</h3>
      <div style={styles.grid}>
        {skills.map((skill, index) => (
          <div key={index} style={styles.skillPill}>
            <div style={styles.skillHeader}>
              <span style={styles.skillName}>{skill.name}</span>
              {skill.category && <span style={styles.categoryBadge}>{skill.category}</span>}
            </div>
            {skill.evidence && <div style={styles.evidenceText}>"{skill.evidence}"</div>}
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
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: '0.75rem',
  },
  skillPill: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '0.75rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  skillHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
  },
  skillName: {
    fontWeight: '600',
    fontSize: '0.9rem',
    color: '#0f172a',
  },
  categoryBadge: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#475569',
    backgroundColor: '#e2e8f0',
    padding: '0.15rem 0.4rem',
    borderRadius: '4px',
  },
  evidenceText: {
    fontSize: '0.78rem',
    color: '#64748b',
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#64748b',
    margin: 0,
  },
};
