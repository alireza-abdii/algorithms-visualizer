import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium',
    'transition-[transform,background-color,border-color,color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.97] cursor-pointer select-none',
    'disabled:pointer-events-none disabled:opacity-45',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'bg-elevated text-primary border border-hairline hover:border-strong hover:bg-surface',
        primary: 'bg-accent text-white dark:text-[#090A0D] font-semibold hover:opacity-90 border border-transparent',
        elevated: 'bg-surface text-primary border border-strong shadow-xs hover:bg-elevated',
        ghost: 'bg-transparent text-secondary hover:text-primary hover:bg-elevated border border-transparent',
        outline: 'bg-transparent text-primary border border-strong hover:bg-elevated',
        danger: 'bg-viz-swap/15 text-viz-swap border border-viz-swap/35 hover:bg-viz-swap/25',
      },
      size: {
        sm: 'h-8 px-2.5 text-xs rounded-sm',
        md: 'h-9 px-3.5 text-sm rounded-md',
        lg: 'h-10 px-4 text-sm rounded-md',
        icon: 'size-9 rounded-md',
        pill: 'h-8 px-3 text-xs rounded-pill',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
