import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { useIsMobile } from '@/lib/useMediaQuery';
import { cn } from '@/lib/utils';
import type { CallStackPayload, SemanticVizState } from '@/types/visualization';

export interface CallStackPanelProps {
  payload: CallStackPayload;
  playbackSpeed: number;
  className?: string;
}

const FRAME_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-hairline text-primary',
  active: 'bg-viz-active/14 border-viz-active text-primary',
  compare: 'bg-viz-compare/14 border-viz-compare text-primary',
  swap: 'bg-viz-swap/14 border-viz-swap text-primary',
  pivot: 'bg-viz-pivot/14 border-viz-pivot text-primary',
  found: 'bg-viz-found/16 border-viz-found text-primary',
  sorted: 'bg-viz-sorted/14 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-50',
};

export function CallStackPanel({ payload, playbackSpeed, className }: CallStackPanelProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const isMobile = useIsMobile();
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const memoEntries = payload.memoTable ? Object.entries(payload.memoTable) : [];

  return (
    <div className={cn('space-y-3', className)}>
      <div className="rounded-md bg-inset border border-hairline p-4 space-y-2 min-h-48">
        <div className="flex items-center justify-between border-b border-hairline pb-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            Execution Call Stack
          </span>
          <Badge variant="mono">{payload.frames.length} active frames</Badge>
        </div>

        {payload.frames.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted">Call stack empty</div>
        ) : (
          <div className="space-y-2 pt-1">
            <AnimatePresence mode="popLayout" initial={false}>
              {payload.frames.map((frame) => {
                const indentPx = isMobile
                  ? Math.min(frame.depth * 8, 44)
                  : Math.min(frame.depth * 14, 112);
                return (
                  <motion.div
                    key={frame.id}
                    layout={!prefersReducedMotion}
                    initial={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10, scale: 0.97 }
                    }
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 10, scale: 0.97 }
                    }
                    transition={transition}
                    style={{ marginLeft: `${indentPx}px` }}
                    className={cn(
                      'rounded-sm border px-3 py-2 flex flex-wrap items-center justify-between gap-2 will-change-transform',
                      FRAME_STATE_CLASSES[frame.state]
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-[10px] rounded-xs bg-inset border border-hairline px-1.5 py-0.5 text-muted">
                        d={frame.depth}
                      </span>
                      <code className="font-mono-tabular text-xs font-semibold truncate">
                        {frame.call}
                        <span className="font-normal text-secondary">({frame.args})</span>
                      </code>
                    </div>

                    {frame.returnValue !== undefined ? (
                      <Badge variant="found">→ {frame.returnValue}</Badge>
                    ) : null}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {memoEntries.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            Memoization Cache
          </div>
          <div className="flex flex-wrap gap-1.5">
            {memoEntries.map(([key, value]) => (
              <div
                key={key}
                className="rounded-sm bg-inset border border-hairline px-2.5 py-1 font-mono-tabular text-xs flex items-center gap-1.5"
              >
                <span className="text-muted">{key}:</span>
                <span className="font-semibold text-viz-found">{String(value)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {payload.outputSummary ? (
        <div className="rounded-md bg-viz-found/10 border border-viz-found/35 px-3.5 py-2 font-mono-tabular text-xs font-medium text-primary">
          {payload.outputSummary}
        </div>
      ) : null}
    </div>
  );
}
