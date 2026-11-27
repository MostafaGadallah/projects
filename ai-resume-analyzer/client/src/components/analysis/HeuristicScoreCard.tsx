import React from 'react';

interface Props {
  score?: number;
}

export function HeuristicScoreCard({ score }: Props) {
  if (score === undefined || score === null) return null;

  const scoreColor =
    score >= 75 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
  const scoreBg =
    score >= 75 ? '#f0fdf4' : score >= 50 ? '#fffbeb' : '#fef2f2';

  return (
    <div style={{ ...styles.card, backgroundColor: scoreBg }}>
      <div style={styles.scoreRow}>
        <div>
          <h3 style={styles.title}>AI-Generated Heuristic Match Score</h3>
          <p style={styles.disclaimer}>
            This score is an AI-generated heuristic calculated from skill overlap and job description requirement alignment.
            <strong> It is NOT an objective hiring score or prediction of hiring probability.</strong>
          </p>
        </div>
        <div style={{ ...styles.badge, color: scoreColor, borderColor: scoreColor }}>
          <span style={styles.scoreNumber}>{score}</span>
          <span style={styles.scoreMax}>/ 100</span>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    padding: '1.25rem 1.5rem',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    marginBottom: '1.5rem',
  },
  scoreRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: '700',
    margin: '0 0 0.35rem 0',
    color: '#0f172a',
  },
  disclaimer: {
    fontSize: '0.85rem',
    color: '#475569',
    margin: 0,
    lineHeight: '1.4',
  },
  badge: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '0.2rem',
    padding: '0.5rem 1rem',
    borderRadius: '100px',
    backgroundColor: '#ffffff',
    borderWidth: '2px',
    borderStyle: 'solid',
  },
  scoreNumber: {
    fontSize: '1.75rem',
    fontWeight: '800',
  },
  scoreMax: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#64748b',
  },
};
