import { motion, useReducedMotion } from 'motion/react';
import type { PlaybackStatus } from '@/engine/usePlayback';
import { EASE_OUT_CRISP, REDUCED_TRANSITION } from '@/lib/motion';
import { cn, formatMetric } from '@/lib/utils';
import type { StepMetrics } from '@/types/visualization';

export interface TelemetryTickerProps {
  metrics: StepMetrics;
  previousMetrics?: StepMetrics;
  stepIndex: number;
  totalSteps: number;
  status: PlaybackStatus;
  className?: string;
}

interface MetricCellDef {
  key: keyof StepMetrics;
  label: string;
  accentClass: string;
  dotClass: string;
}

const METRIC_CELLS: readonly (MetricCellDef & { shortLabel: string })[] = [
  {
    key: 'comparisons',
    label: 'Comparisons',
    shortLabel: 'Cmp',
    accentClass: 'text-viz-compare border-viz-compare/35 bg-viz-compare/10',
    dotClass: 'bg-viz-compare',
  },
  {
    key: 'swaps',
    label: 'Swaps / Writes',
    shortLabel: 'Swp',
    accentClass: 'text-viz-swap border-viz-swap/35 bg-viz-swap/10',
    dotClass: 'bg-viz-swap',
  },
  {
    key: 'arrayAccesses',
    label: 'Accesses',
    shortLabel: 'Acc',
    accentClass: 'text-viz-active border-viz-active/35 bg-viz-active/10',
    dotClass: 'bg-viz-active',
  },
  {
    key: 'recursionDepth',
    label: 'Call Depth',
    shortLabel: 'Depth',
    accentClass: 'text-viz-pivot border-viz-pivot/35 bg-viz-pivot/10',
    dotClass: 'bg-viz-pivot',
  },
];

export function TelemetryTicker({
  metrics,
  previousMetrics,
  stepIndex,
  totalSteps,
  status,
  className,
}: TelemetryTickerProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = prefersReducedMotion ? REDUCED_TRANSITION : EASE_OUT_CRISP;

  return (
    <section
      aria-label="Live algorithm execution telemetry"
      className={cn(className)}
    >
      {/* Compact single-row mobile telemetry strip */}
      <div className="sm:hidden grid grid-cols-4 gap-1.5">
        {METRIC_CELLS.map((cell) => {
          const value = metrics[cell.key];
          const prevValue = previousMetrics ? previousMetrics[cell.key] : value;
          const hasChanged = value - prevValue > 0;
          return (
            <div
              key={cell.key}
              className={cn(
                'rounded-sm px-2 py-1.5 border flex items-center justify-between gap-1 font-mono-tabular text-[11px]',
                hasChanged ? cell.accentClass : 'bg-inset border-hairline text-primary'
              )}
            >
              <span className="text-[10px] font-semibold uppercase text-muted">
                {cell.shortLabel}
              </span>
              <span className="font-semibold text-primary">{formatMetric(value)}</span>
            </div>
          );
        })}
      </div>

      {/* Desktop 5-card telemetry ticker */}
      <div className="hidden sm:grid sm:grid-cols-5 gap-2">
        <div className="rounded-md bg-inset px-3 py-2 border border-hairline flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">
              Frame
            </span>
            <span
              className={cn(
                'font-mono-tabular text-[10px] uppercase',
                status === 'playing'
                  ? 'text-viz-active'
                  : status === 'completed'
                    ? 'text-viz-found'
                    : 'text-muted'
              )}
            >
              {status}
            </span>
          </div>
          <div className="font-mono-tabular text-sm font-semibold text-primary mt-1">
            {formatMetric(stepIndex + 1)}{' '}
            <span className="text-xs font-normal text-muted">/ {formatMetric(totalSteps)}</span>
          </div>
        </div>

        {METRIC_CELLS.map((cell) => {
          const value = metrics[cell.key];
          const prevValue = previousMetrics ? previousMetrics[cell.key] : value;
          const delta = value - prevValue;
          const hasChanged = delta > 0;

          return (
            <div
              key={cell.key}
              className={cn(
                'rounded-md px-3 py-2 border transition-[background-color,border-color] duration-150 ease-[var(--ease-out)] flex flex-col justify-between',
                hasChanged ? cell.accentClass : 'bg-inset border-hairline'
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">
                  {cell.label}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 rounded-pill transition-opacity duration-150',
                    cell.dotClass,
                    hasChanged ? 'opacity-100' : 'opacity-30'
                  )}
                />
              </div>

              <div className="flex items-baseline justify-between gap-1 mt-1">
                <motion.span
                  key={`${cell.key}-${value}`}
                  initial={prefersReducedMotion ? false : { opacity: 0.75, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={transition}
                  className="font-mono-tabular text-sm font-semibold text-primary inline-block"
                >
                  {formatMetric(value)}
                </motion.span>
                {hasChanged ? (
                  <span className="font-mono-tabular text-[10px] font-semibold opacity-90">
                    +{delta}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
