import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'blue',
}) => {
  const variantStyles = {
    blue: { bg: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6' },
    emerald: { bg: 'rgba(16, 185, 129, 0.12)', color: '#10b981' },
    amber: { bg: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' },
    rose: { bg: 'rgba(239, 68, 68, 0.12)', color: '#ef4444' },
    purple: { bg: 'rgba(168, 85, 247, 0.12)', color: '#a855f7' },
  }[variant];

  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div>
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          {title}
        </span>
        <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '4px' }}>
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {subtitle}
          </div>
        )}
      </div>
      <div
        style={{
          width: '46px',
          height: '46px',
          borderRadius: '10px',
          backgroundColor: variantStyles.bg,
          color: variantStyles.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={22} />
      </div>
    </div>
  );
};
