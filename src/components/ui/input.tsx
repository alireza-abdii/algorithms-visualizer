import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  mono?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', mono = false, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-9 w-full rounded-md bg-inset px-3 py-1.5 text-sm text-primary border border-hairline',
        'placeholder:text-muted transition-colors duration-150',
        'hover:border-strong focus-visible:outline-none focus-visible:border-accent',
        'disabled:cursor-not-allowed disabled:opacity-50',
        mono && 'font-mono-tabular',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
