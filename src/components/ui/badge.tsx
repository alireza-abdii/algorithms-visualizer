import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import { cn } from '@/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'bg-elevated text-secondary border-hairline',
        accent: 'bg-accent/12 text-accent border-accent/25',
        mono: 'font-mono-tabular bg-inset text-primary border-hairline',
        active: 'font-mono-tabular bg-viz-active/14 text-viz-active border-viz-active/30',
        compare: 'font-mono-tabular bg-viz-compare/14 text-viz-compare border-viz-compare/30',
        swap: 'font-mono-tabular bg-viz-swap/14 text-viz-swap border-viz-swap/30',
        pivot: 'font-mono-tabular bg-viz-pivot/14 text-viz-pivot border-viz-pivot/30',
        found: 'font-mono-tabular bg-viz-found/14 text-viz-found border-viz-found/30',
        sorted: 'font-mono-tabular bg-viz-sorted/14 text-viz-sorted border-viz-sorted/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
