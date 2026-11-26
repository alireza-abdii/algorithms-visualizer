import { useState, type KeyboardEvent } from 'react';
import { PlaySquare } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { InteractiveOpSpec } from '@/types/visualization';

export interface OperationConsoleProps {
  ops: readonly InteractiveOpSpec<unknown>[];
  currentInput: unknown;
  onExecute: (nextInput: unknown) => void;
  className?: string;
}

export function OperationConsole({
  ops,
  currentInput,
  onExecute,
  className,
}: OperationConsoleProps) {
  const needsValueInput = ops.some((op) => op.requiresValue);
  const firstValOp = ops.find((op) => op.requiresValue);
  const [argValue, setArgValue] = useState(firstValOp?.defaultValue ?? '42');

  const runOp = (op: InteractiveOpSpec<unknown>) => {
    const next = op.apply(currentInput, argValue);
    if (next === null) {
      toast.error('Invalid operation value', {
        description: `Check the argument for ${op.label} and try again.`,
      });
      return;
    }
    onExecute(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && firstValOp) {
      event.preventDefault();
      runOp(firstValOp);
    }
  };

  return (
    <section
      aria-label="Live data structure operations"
      className={cn(
        'rounded-md bg-surface border border-hairline px-3 sm:px-3.5 py-2.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2',
        className
      )}
    >
      <div className="flex items-center justify-between sm:justify-start gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted mr-1">
          <PlaySquare className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
          <span>Live Operations</span>
        </div>

        {needsValueInput ? (
          <Input
            mono
            aria-label="Operation argument value"
            value={argValue}
            placeholder={firstValOp?.valuePlaceholder ?? 'value (e.g. 42)'}
            onChange={(e) => setArgValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className="h-9 sm:h-8 w-36 sm:w-36 text-base sm:text-xs"
          />
        ) : null}
      </div>

      <div className="scroll-rail sm:flex-wrap items-center gap-1.5">
        {ops.map((op) => (
          <Button
            key={op.id}
            type="button"
            size="sm"
            variant={op.variant === 'primary' ? 'primary' : 'outline'}
            onClick={() => runOp(op)}
            className={cn(
              'shrink-0 h-9 sm:h-8 px-3 sm:px-2.5 font-mono-tabular text-xs',
              op.variant === 'destructive'
                ? 'border-viz-swap/40 text-viz-swap hover:bg-viz-swap/10'
                : ''
            )}
          >
            {op.label}
          </Button>
        ))}
      </div>
    </section>
  );
}
