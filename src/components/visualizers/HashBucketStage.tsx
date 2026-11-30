import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { HashBucketPayload, SemanticVizState } from '@/types/visualization';

export interface HashBucketStageProps {
  payload: HashBucketPayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const ENTRY_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-viz-default-border text-primary',
  active: 'bg-viz-active/18 border-viz-active text-primary shadow-xs',
  compare: 'bg-viz-compare/18 border-viz-compare text-primary shadow-xs',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary shadow-xs',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary shadow-xs',
  found: 'bg-viz-found/20 border-viz-found text-primary shadow-xs',
  sorted: 'bg-viz-sorted/18 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-45',
};

export function HashBucketStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: HashBucketStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const entryCount = payload.buckets.reduce((sum, slot) => sum + slot.entries.length, 0);
  const bucketCount = Math.max(1, payload.bucketCount);
  const loadFactor = entryCount / bucketCount;
  const loadRatio = Math.min(1, loadFactor / 1.5);
  const highLoad = loadFactor > 0.75;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">buckets = {payload.bucketCount}</Badge>
        <Badge variant="mono">entries = {entryCount}</Badge>
        <Badge variant={highLoad ? 'compare' : 'found'}>α = {loadFactor.toFixed(2)}</Badge>
        {payload.hashFormula ? <Badge variant="active">{payload.hashFormula}</Badge> : null}
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-muted">
          <span>Load Factor Gauge (n / M)</span>
          <span>{Math.round(loadFactor * 100)}% capacity</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-inset border border-hairline overflow-hidden">
          <div
            className={cn(
              'h-full w-full origin-left transition-transform duration-200',
              highLoad ? 'bg-viz-compare' : 'bg-accent'
            )}
            style={{ transform: `scaleX(${loadRatio})` }}
          />
        </div>
      </div>

      <section
        tabIndex={0}
        aria-label="Hash bucket chains"
        className="rounded-md bg-inset border border-hairline p-2.5 sm:p-3 space-y-2 overflow-x-auto"
      >
        {payload.buckets.map((slot) => {
          const isActiveBucket = payload.activeBucket === slot.index;
          return (
            <div
              key={slot.index}
              className={cn(
                'flex items-center gap-2 rounded-sm border px-2.5 py-2 min-w-max transition-colors',
                isActiveBucket
                  ? 'bg-viz-active/8 border-viz-active/60'
                  : 'bg-surface/65 border-hairline'
              )}
            >
              <span
                className={cn(
                  'w-9 h-8 rounded-xs border flex items-center justify-center font-mono-tabular text-xs font-semibold shrink-0',
                  isActiveBucket
                    ? 'bg-viz-active/18 border-viz-active text-primary'
                    : 'bg-inset border-hairline text-muted'
                )}
              >
                [{slot.index}]
              </span>

              <ArrowRight
                className="size-3.5 text-muted shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />

              {slot.entries.length === 0 ? (
                <span className="font-mono-tabular text-xs text-muted px-1">NULL</span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {slot.entries.map((entry, idx) => {
                      const state = entry.state ?? highlights[entry.key] ?? 'default';
                      const isLast = idx === slot.entries.length - 1;
                      return (
                        <motion.div
                          key={entry.key}
                          layout={!prefersReducedMotion}
                          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                          transition={transition}
                          className="flex items-center gap-1.5 will-change-transform"
                        >
                          <div
                            className={cn(
                              'rounded-sm border px-2.5 py-1 flex items-center gap-1.5 font-mono-tabular text-xs',
                              ENTRY_STATE_CLASSES[state]
                            )}
                          >
                            <span className="font-semibold">{entry.key}</span>
                            <span className="text-muted">→</span>
                            <span className="font-semibold text-accent">{String(entry.value)}</span>
                          </div>
                          <ArrowRight
                            className="size-3.5 text-muted shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          {isLast ? (
                            <span className="font-mono-tabular text-[11px] text-muted">NULL</span>
                          ) : null}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
