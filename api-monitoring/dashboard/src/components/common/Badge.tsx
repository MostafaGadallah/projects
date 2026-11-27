import React from 'react';

interface BadgeProps {
  status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN' | string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, size = 'md' }) => {
  const normalized = status?.toUpperCase() || 'UNKNOWN';

  let badgeClass = 'badge-unknown';
  if (normalized === 'ONLINE' || normalized === 'SUCCESS') {
    badgeClass = 'badge-online';
  } else if (normalized === 'OFFLINE' || normalized === 'FAILURE') {
    badgeClass = 'badge-offline';
  }

  return (
    <span className={`badge ${badgeClass} ${size === 'sm' ? 'text-xs' : ''}`}>
      <span className="badge-dot pulse" />
      {normalized}
    </span>
  );
};
