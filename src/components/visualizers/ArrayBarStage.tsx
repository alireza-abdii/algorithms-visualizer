import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type {
  ArrayBarPayload,
  PointerMarker,
  SemanticVizState,
} from '@/types/visualization';

export interface ArrayBarStageProps {
  payload: ArrayBarPayload;
  highlights: Record<string | number, SemanticVizState>;
  pointers?: readonly PointerMarker[];
  playbackSpeed: number;
  className?: string;
}

const BAR_FILL_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-viz-default border-viz-default-border',
  active: 'bg-viz-active border-viz-active',
  compare: 'bg-viz-compare border-viz-compare',
  swap: 'bg-viz-swap border-viz-swap',
  pivot: 'bg-viz-pivot border-viz-pivot',
  found: 'bg-viz-found border-viz-found',
  sorted: 'bg-viz-sorted border-viz-sorted',
  eliminated: 'bg-viz-eliminated border-hairline opacity-35',
};

const POINTER_PILL_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface text-secondary border-hairline',
  active: 'bg-viz-active/15 text-viz-active border-viz-active/40',
  compare: 'bg-viz-compare/15 text-viz-compare border-viz-compare/40',
  swap: 'bg-viz-swap/15 text-viz-swap border-viz-swap/40',
  pivot: 'bg-viz-pivot/15 text-viz-pivot border-viz-pivot/40',
  found: 'bg-viz-found/15 text-viz-found border-viz-found/40',
  sorted: 'bg-viz-sorted/15 text-viz-sorted border-viz-sorted/40',
  eliminated: 'bg-inset text-muted border-hairline opacity-60',
};

function groupPointersByIndex(
  pointers?: readonly PointerMarker[]
): Map<number, PointerMarker[]> {
  const map = new Map<number, PointerMarker[]>();
  if (!pointers) {
    return map;
  }
  for (const pointer of pointers) {
    const existing = map.get(pointer.index);
    if (existing) {
      existing.push(pointer);
    } else {
      map.set(pointer.index, [pointer]);
    }
  }
  return map;
}

export function ArrayBarStage({
  payload,
  highlights,
  pointers,
  playbackSpeed,
  className,
}: ArrayBarStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const values = payload.values;
  const count = values.length;
  const hasNegatives = values.some((v) => v < 0);
  const maxPositive = Math.max(1, ...values.map((v) => (v > 0 ? v : 0)));
  const maxNegative = Math.max(1, ...values.map((v) => (v < 0 ? Math.abs(v) : 0)));
  const maxAbs = Math.max(1, ...values.map((v) => Math.abs(v)));

  const pointerMap = groupPointersByIndex(pointers);

  const pivotLineBottomPct =
    payload.pivotValue !== undefined && !hasNegatives
      ? Math.min(96, Math.max(6, Math.round((Math.abs(payload.pivotValue) / maxAbs) * 100)))
      : undefined;

  const gapArchPair = (() => {
    if (!payload.gap || payload.gap <= 0 || count < 2) {
      return null;
    }
    const highlightedIndices = Object.entries(highlights)
      .filter(([, state]) => state === 'compare' || state === 'active' || state === 'swap')
      .map(([key]) => Number(key))
      .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < count)
      .sort((a, b) => a - b);

    for (let k = 0; k < highlightedIndices.length; k++) {
      const start = highlightedIndices[k]!;
      const end = start + payload.gap;
      if (end < count && highlightedIndices.includes(end)) {
        return [start, end] as const;
      }
    }
    if (highlightedIndices.length >= 2) {
      return [highlightedIndices[0]!, highlightedIndices[1]!] as const;
    }
    return null;
  })();

  const positiveTrackRatio = hasNegatives ? maxPositive / (maxPositive + maxNegative) : 1;

  return (
    <div className={cn('space-y-3', className)}>
      {(payload.pivotValue !== undefined || payload.gap !== undefined) && (
        <div className="flex flex-wrap items-center gap-2">
          {payload.pivotValue !== undefined ? (
            <Badge variant="pivot">pivot = {payload.pivotValue}</Badge>
          ) : null}
          {payload.gap !== undefined ? (
            <Badge variant="active">gap = {payload.gap}</Badge>
          ) : null}
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Array bars stage"
        className="relative rounded-md bg-inset border border-hairline px-2.5 sm:px-4 pt-5 sm:pt-6 pb-3 overflow-x-auto"
      >
        {gapArchPair && count > 1 ? (
          <svg
            viewBox="0 0 100 18"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="w-full h-5 mb-1 overflow-visible pointer-events-none"
          >
            {(() => {
              const x1 = ((gapArchPair[0] + 0.5) / count) * 100;
              const x2 = ((gapArchPair[1] + 0.5) / count) * 100;
              const midX = (x1 + x2) / 2;
              return (
                <path
                  d={`M ${x1} 17 Q ${midX} 1 ${x2} 17`}
                  fill="none"
                  stroke="var(--viz-compare)"
                  strokeWidth="1.4"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })()}
          </svg>
        ) : null}

        <div
          className="relative w-full"
          style={{ minWidth: count > 10 ? `${count * 26}px` : undefined }}
        >
          {pivotLineBottomPct !== undefined ? (
            <div
              aria-hidden="true"
              style={{ bottom: `${pivotLineBottomPct}%` }}
              className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-viz-pivot/75"
            />
          ) : null}

          <div
            className={cn(
              'relative grid gap-1 sm:gap-2 items-end',
              count === 0 ? 'h-36 sm:h-44' : ''
            )}
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, count)}, minmax(0, 1fr))`,
            }}
          >
            {count === 0 ? (
              <div className="col-span-full flex h-full items-center justify-center text-xs text-muted">
                Empty array
              </div>
            ) : (
              values.map((val, idx) => {
                const state = highlights[idx] ?? 'default';
                const labelText = payload.labels?.[idx] ?? String(val);
                const cellPointers = pointerMap.get(idx);

                const positiveScale = val >= 0 ? Math.max(0.06, val / maxPositive) : 0;
                const negativeScale = val < 0 ? Math.max(0.06, Math.abs(val) / maxNegative) : 0;
                const simpleScale = Math.max(0.06, Math.abs(val) / maxAbs);

                return (
                  <div key={idx} className="flex flex-col items-center gap-1 min-w-0">
                    <span
                      className={cn(
                        'font-mono-tabular text-[10px] sm:text-[11px] font-medium truncate max-w-full',
                        state === 'eliminated' ? 'text-muted opacity-40' : 'text-secondary'
                      )}
                    >
                      {labelText}
                    </span>

                    {hasNegatives ? (
                      <div className="relative w-full h-40 sm:h-48 flex flex-col">
                        <div
                          style={{ height: `${Math.round(positiveTrackRatio * 100)}%` }}
                          className="w-full flex items-end"
                        >
                          {val >= 0 ? (
                            <motion.div
                              initial={false}
                              animate={{ scaleY: positiveScale }}
                              transition={transition}
                              style={{ transformOrigin: 'bottom' }}
                              className={cn(
                                'w-full h-full rounded-t-sm border will-change-transform',
                                BAR_FILL_CLASSES[state]
                              )}
                            />
                          ) : null}
                        </div>

                        <div className="w-full border-t border-dashed border-strong" />

                        <div
                          style={{ height: `${Math.round((1 - positiveTrackRatio) * 100)}%` }}
                          className="w-full flex items-start"
                        >
                          {val < 0 ? (
                            <motion.div
                              initial={false}
                              animate={{ scaleY: negativeScale }}
                              transition={transition}
                              style={{ transformOrigin: 'top' }}
                              className={cn(
                                'w-full h-full rounded-b-sm border will-change-transform',
                                BAR_FILL_CLASSES[state]
                              )}
                            />
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <div className="relative w-full h-36 sm:h-44 flex items-end">
                        <motion.div
                          initial={false}
                          animate={{ scaleY: simpleScale }}
                          transition={transition}
                          style={{ transformOrigin: 'bottom' }}
                          className={cn(
                            'w-full h-full rounded-t-sm border will-change-transform',
                            BAR_FILL_CLASSES[state]
                          )}
                        />
                      </div>
                    )}

                    <span className="font-mono-tabular text-[10px] text-muted">{idx}</span>

                    <div className="min-h-5 flex flex-wrap items-center justify-center gap-0.5">
                      {cellPointers?.map((pointer) => (
                        <span
                          key={pointer.id}
                          className={cn(
                            'font-mono-tabular rounded-xs border px-1 py-0.25 text-[10px] font-semibold leading-tight',
                            POINTER_PILL_CLASSES[pointer.tone ?? 'active']
                          )}
                        >
                          {pointer.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {payload.auxiliaryValues && payload.auxiliaryValues.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            {payload.auxiliaryLabel ?? 'Auxiliary Buffer'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {payload.auxiliaryValues.map((val, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center rounded-sm bg-inset border border-hairline px-2 py-1 min-w-8"
              >
                <span className="font-mono-tabular text-xs font-semibold text-primary">
                  {val}
                </span>
                <span className="font-mono-tabular text-[9px] text-muted">[{idx}]</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {payload.buckets && payload.buckets.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            Digit / Counting Buckets
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {payload.buckets.map((bucket) => (
              <div
                key={bucket.label}
                className="rounded-sm bg-inset border border-hairline p-1.5 flex flex-col items-center gap-1 min-h-14"
              >
                <span className="font-mono-tabular text-[10px] font-semibold text-accent border-b border-hairline w-full text-center pb-0.5">
                  {bucket.label}
                </span>
                <div className="flex flex-col gap-0.5 w-full items-center">
                  {bucket.items.map((item, itemIdx) => (
                    <span
                      key={itemIdx}
                      className="font-mono-tabular text-[10px] text-primary bg-surface border border-hairline rounded-xs px-1"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
