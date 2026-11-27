import React from 'react';
import { CalendarX } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = <CalendarX size={48} style={{ color: '#94a3b8' }} />,
  title,
  description,
  action,
}) => {
  return (
    <div className="card flex flex-col items-center justify-center p-12 text-center gap-4">
      <div style={{ padding: '1rem', backgroundColor: '#f1f5f9', borderRadius: '50%' }}>
        {icon}
      </div>
      <div>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
          {title}
        </h3>
        <p style={{ fontSize: '0.875rem', color: '#64748b', maxWidth: '400px' }}>{description}</p>
      </div>
      {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
    </div>
  );
};
