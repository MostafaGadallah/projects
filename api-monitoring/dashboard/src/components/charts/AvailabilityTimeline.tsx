import React from 'react';
import type { MonitoringCheck } from '../../types';

interface AvailabilityTimelineProps {
  checks: MonitoringCheck[];
  maxItems?: number;
}

export const AvailabilityTimeline: React.FC<AvailabilityTimelineProps> = ({ checks, maxItems = 40 }) => {
  const items = checks.slice(0, maxItems).reverse();

  if (items.length === 0) {
    return <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>No check history yet.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '28px', width: '100%' }}>
        {items.map((check) => (
          <div
            key={check.id}
            title={`${new Date(check.checkedAt).toLocaleString()} — ${
              check.isSuccess ? `Success (${check.responseTime}ms)` : check.errorMessage || `Failed (${check.statusCode})`
            }`}
            style={{
              flex: 1,
              height: '100%',
              borderRadius: '3px',
              backgroundColor: check.isSuccess ? 'var(--success)' : 'var(--danger)',
              opacity: 0.85,
              transition: 'all 0.15s ease',
              cursor: 'pointer',
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-dim)' }}>
        <span>Oldest</span>
        <span>Recent</span>
      </div>
    </div>
  );
};
