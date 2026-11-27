import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface LoadingStateProps {
  message?: string;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Loading workspace data...',
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full py-16 flex flex-col items-center justify-center text-center gap-3 text-slate-500 dark:text-slate-400',
        className
      )}
    >
      <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-500" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
};
