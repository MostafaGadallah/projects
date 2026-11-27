import React from 'react';

interface Props {
  topics: string[];
}

export function InterviewTopicsSection({ topics }: Props) {
  if (!topics || topics.length === 0) {
    return (
      <div style={styles.card}>
        <h3 style={styles.title}>Recommended Interview Prep Topics</h3>
        <p style={styles.emptyText}>No specific interview prep topics generated.</p>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <h3 style={styles.title}>Recommended Interview Prep Topics ({topics.length})</h3>
      <p style={styles.disclaimer}>
        Suggested topics based on skill gaps or key experience points to help you prepare for candidate interviews.
      </p>
      <ul style={styles.list}>
        {topics.map((topic, index) => (
          <li key={index} style={styles.listItem}>
            {topic}
          </li>
        ))}
      </ul>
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
    marginBottom: '0.25rem',
  },
  disclaimer: {
    fontSize: '0.82rem',
    color: '#64748b',
    marginBottom: '1rem',
  },
  list: {
    margin: 0,
    paddingLeft: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  listItem: {
    fontSize: '0.9rem',
    color: '#334155',
    lineHeight: '1.5',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: '#94a3b8',
    margin: 0,
  },
};
