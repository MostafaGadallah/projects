import React from 'react';
import { OrderStatus } from '../../types';

interface BadgeProps {
  status?: OrderStatus | 'ADMIN' | 'CUSTOMER' | string;
  children?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({ status, children }) => {
  const normalizedStatus = (status || '').toLowerCase();
  const className = `badge badge-${normalizedStatus}`;

  return <span className={className}>{children || status}</span>;
};
