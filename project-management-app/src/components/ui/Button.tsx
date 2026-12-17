import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const variants = {
      primary:
        'bg-blue-600 hover:bg-blue-700 text-white shadow-sm focus-visible:ring-blue-500 dark:bg-blue-600 dark:hover:bg-blue-500',
      secondary:
        'bg-slate-100 hover:bg-slate-200 text-slate-900 focus-visible:ring-slate-400 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100',
      outline:
        'border border-slate-300 hover:bg-slate-100 text-slate-700 focus-visible:ring-slate-400 dark:border-slate-700 dark:hover:bg-slate-800 dark:text-slate-300',
      ghost:
        'hover:bg-slate-100 text-slate-600 hover:text-slate-900 focus-visible:ring-slate-400 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-100',
      danger:
        'bg-red-600 hover:bg-red-700 text-white focus-visible:ring-red-500 dark:bg-red-600 dark:hover:bg-red-500',
    };

    const sizes = {
      sm: 'h-11 px-3.5 text-sm gap-1.5 rounded-md',
      md: 'h-11 px-4 text-sm gap-2 rounded-lg',
      lg: 'h-12 px-6 text-base gap-2.5 rounded-lg',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
