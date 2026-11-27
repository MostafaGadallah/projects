import React from 'react';
import { Loader2 } from 'lucide-react';

export const Spinner: React.FC<{ size?: number; label?: string }> = ({ size = 32, label }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 gap-3">
      <Loader2 className="animate-spin text-indigo-600" size={size} style={{ color: '#4f46e5' }} />
      {label && <p style={{ fontSize: '0.875rem', color: '#64748b' }}>{label}</p>}
    </div>
  );
};
