import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { IntervalTimelinePayload, SemanticVizState } from '@/types/visualization';

export interface IntervalTimelineStageProps {
  payload: IntervalTimelinePayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const BAR_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-viz-default-border text-primary',
  active: 'bg-viz-active/20 border-viz-active text-primary',
  compare: 'bg-viz-compare/22 border-viz-compare text-primary shadow-xs',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary',
  found: 'bg-viz-found/22 border-viz-found text-primary shadow-xs',
  sorted: 'bg-viz-sorted/18 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-40',
};

export function IntervalTimelineStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: IntervalTimelineStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const minTime = payload.intervals.reduce((acc, item) => Math.min(acc, item.start), 0);
  const maxTime = Math.max(
    1,
    payload.intervals.reduce((acc, item) => Math.max(acc, item.end), 1)
  );
  const span = Math.max(1, maxTime - minTime);

  const selectedCount = payload.intervals.filter(
    (item) => (item.state ?? highlights[item.id]) === 'found'
  ).length;
  const sweepPct =
    payload.sweepTime !== undefined
      ? Math.max(0, Math.min(100, ((payload.sweepTime - minTime) / span) * 100))
      : undefined;

  const ticks = Array.from({ length: Math.min(13, span + 1) }, (_, idx) =>
    Math.round(minTime + (idx * span) / Math.max(1, Math.min(12, span)))
  );

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">intervals = {payload.intervals.length}</Badge>
        <Badge variant="found">selected = {selectedCount}</Badge>
        {payload.sweepTime !== undefined ? (
          <Badge variant="active">lastEndTime = {payload.sweepTime}</Badge>
        ) : null}
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Activity intervals timeline"
        className="rounded-md bg-inset border border-hairline p-2.5 sm:p-4 space-y-2.5 overflow-x-auto"
      >
        <div className="relative min-w-[280px] sm:min-w-[420px] space-y-2">
          {/* Vertical finish-time sweep line */}
          {sweepPct !== undefined ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-6 w-px border-l-2 border-dashed border-viz-active/80 z-10 transition-[left] duration-200"
              style={{ left: `calc(4rem + (100% - 4rem) * ${sweepPct / 100})` }}
            />
          ) : null}

          {payload.intervals.map((item) => {
            const state = item.state ?? highlights[item.id] ?? 'default';
            const leftPct = ((item.start - minTime) / span) * 100;
            const widthPct = Math.max(3, ((item.end - item.start) / span) * 100);
            const emphasized = state === 'compare' || state === 'found';

            return (
              <div key={item.id} className="flex items-center gap-2 h-8">
                <span className="w-14 shrink-0 font-mono-tabular text-[11px] font-semibold text-secondary truncate">
                  {item.label}
                </span>

                <div className="relative flex-1 h-7 rounded-sm bg-surface/60 border border-hairline">
                  <motion.div
                    initial={false}
                    animate={{ scaleY: prefersReducedMotion ? 1 : emphasized ? 1.06 : 1 }}
                    transition={transition}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={cn(
                      'absolute top-0.5 bottom-0.5 rounded-xs border px-1.5 flex items-center justify-center',
                      'font-mono-tabular text-[10px] font-semibold truncate will-change-transform',
                      BAR_STATE_CLASSES[state]
                    )}
                  >
                    [{item.start}..{item.end}]
                  </motion.div>
                </div>
              </div>
            );
          })}

          {/* Timeline scale ticks */}
          <div className="flex items-center gap-2 pt-1">
            <span className="w-14 shrink-0 font-mono-tabular text-[10px] text-muted">time</span>
            <div className="flex-1 flex items-center justify-between font-mono-tabular text-[10px] text-muted border-t border-hairline pt-1">
              {ticks.map((tick, idx) => (
                <span key={`${tick}-${idx}`}>{tick}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
