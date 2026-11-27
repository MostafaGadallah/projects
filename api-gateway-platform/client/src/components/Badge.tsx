import React from 'react';

interface BadgeProps {
  status?: string | number;
  label?: string;
}

export const Badge: React.FC<BadgeProps> = ({ status, label }) => {
  const text = label || String(status);
  const statusNum = typeof status === 'number' ? status : parseInt(String(status), 10);

  let variantClass = 'badge-info';

  if (!isNaN(statusNum)) {
    if (statusNum >= 200 && statusNum < 300) variantClass = 'badge-success';
    else if (statusNum === 429) variantClass = 'badge-warning';
    else if (statusNum >= 400) variantClass = 'badge-danger';
  } else {
    const s = String(status).toUpperCase();
    if (s === 'ACTIVE' || s === 'COMPLETED' || s === 'DEVELOPER') variantClass = 'badge-success';
    else if (s === 'REVOKED' || s === 'EXPIRED' || s === 'DISABLED' || s === 'SUSPENDED') variantClass = 'badge-danger';
    else if (s === 'ADMIN') variantClass = 'badge-warning';
  }

  return <span className={`badge ${variantClass}`}>{text}</span>;
};
