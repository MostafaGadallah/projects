import React from 'react';
import { Calendar } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer
      style={{
        backgroundColor: '#ffffff',
        borderTop: '1px solid #e2e8f0',
        marginTop: 'auto',
        padding: '2rem 0',
      }}
    >
      <div className="container flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Calendar size={18} className="text-indigo-600" />
          <span>EventSync Platform</span>
        </div>
        <p className="text-xs text-slate-500">
          Production-grade Event Management Platform Portfolio Project • Express • Prisma • React • TypeScript
        </p>
      </div>
    </footer>
  );
};
