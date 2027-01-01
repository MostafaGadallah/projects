import React, { InputHTMLAttributes, forwardRef, useId } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, className = '', id, ...props }, ref) => {
    // A label with no htmlFor points at nothing: clicking it did not focus the
    // field and a screen reader read it as plain text next to the input.
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const describedBy = error || helperText ? `${inputId}-note` : undefined;

    return (
      <div className="w-full flex flex-col gap-1.5 text-left">
        {label && (
          <label htmlFor={inputId} className="text-xs font-semibold text-zinc-300 tracking-wide uppercase">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-11 px-3.5 py-2.5 bg-zinc-900/80 border rounded-xl text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none transition-all duration-150 ${
            error
              ? 'border-red-500/80 focus:border-red-500 focus:ring-1 focus:ring-red-500'
              : 'border-zinc-800 focus:border-purple-500/80 focus:ring-1 focus:ring-purple-500/50'
          } ${className}`}
          {...props}
        />
        {error && (
          <span id={describedBy} className="text-xs text-red-400 font-medium">
            {error}
          </span>
        )}
        {helperText && !error && (
          <span id={describedBy} className="text-xs text-zinc-500">
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
