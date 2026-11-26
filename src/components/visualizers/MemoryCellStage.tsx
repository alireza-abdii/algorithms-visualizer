import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type {
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
} from '@/types/visualization';

export interface MemoryCellStageProps {
  payload: MemoryCellPayload;
  highlights: Record<string | number, SemanticVizState>;
  pointers?: readonly PointerMarker[];
  playbackSpeed: number;
  className?: string;
}

const CELL_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-viz-default-border text-primary',
  active: 'bg-viz-active/18 border-viz-active text-primary shadow-xs',
  compare: 'bg-viz-compare/18 border-viz-compare text-primary shadow-xs',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary shadow-xs',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary shadow-xs',
  found: 'bg-viz-found/20 border-viz-found text-primary shadow-xs',
  sorted: 'bg-viz-sorted/18 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted',
};

const POINTER_TONE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface text-secondary border-hairline',
  active: 'bg-viz-active/15 text-viz-active border-viz-active/40',
  compare: 'bg-viz-compare/15 text-viz-compare border-viz-compare/40',
  swap: 'bg-viz-swap/15 text-viz-swap border-viz-swap/40',
  pivot: 'bg-viz-pivot/15 text-viz-pivot border-viz-pivot/40',
  found: 'bg-viz-found/15 text-viz-found border-viz-found/40',
  sorted: 'bg-viz-sorted/15 text-viz-sorted border-viz-sorted/40',
  eliminated: 'bg-inset text-muted border-hairline opacity-60',
};

function groupPointers(pointers?: readonly PointerMarker[]): Map<number, PointerMarker[]> {
  const map = new Map<number, PointerMarker[]>();
  if (!pointers) {
    return map;
  }
  for (const pointer of pointers) {
    const bucket = map.get(pointer.index);
    if (bucket) {
      bucket.push(pointer);
    } else {
      map.set(pointer.index, [pointer]);
    }
  }
  return map;
}

export function MemoryCellStage({
  payload,
  highlights,
  pointers,
  playbackSpeed,
  className,
}: MemoryCellStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const pointerMap = groupPointers(pointers);
  const annotationEntries = payload.annotations ? Object.entries(payload.annotations) : [];
  const windowRange = payload.windowRange;

  return (
    <div className={cn('space-y-3', className)}>
      {(payload.target !== undefined || annotationEntries.length > 0 || windowRange) && (
        <div className="flex flex-wrap items-center gap-2">
          {payload.target !== undefined ? (
            <Badge variant="found">target = {String(payload.target)}</Badge>
          ) : null}
          {windowRange ? (
            <Badge variant="active">
              window = [{windowRange[0]}..{windowRange[1]}]
            </Badge>
          ) : null}
          {annotationEntries.map(([key, value]) => (
            <Badge key={key} variant="mono">
              {key}: {String(value)}
            </Badge>
          ))}
        </div>
      )}

      <div
        tabIndex={0}
        role="region"
        aria-label="Memory cells stage"
        className="rounded-md bg-inset border border-hairline px-2.5 py-4 sm:px-4 sm:py-7 overflow-x-auto"
      >
        {payload.cells.length === 0 ? (
          <div className="text-center text-xs text-muted py-4">Empty sequence</div>
        ) : (
          <div className="flex flex-wrap items-start justify-center gap-1.5 sm:gap-2">
            {payload.cells.map((cell, idx) => {
              const state = highlights[idx] ?? 'default';
              const cellPointers = pointerMap.get(idx);
              const inWindow =
                windowRange !== undefined && idx >= windowRange[0] && idx <= windowRange[1];
              const isWindowStart = windowRange !== undefined && idx === windowRange[0];
              const isWindowEnd = windowRange !== undefined && idx === windowRange[1];

              const targetScale =
                prefersReducedMotion
                  ? 1
                  : state === 'eliminated'
                    ? 0.96
                    : state === 'active' || state === 'found' || state === 'swap'
                      ? 1.05
                      : 1;
              const targetOpacity = state === 'eliminated' ? 0.32 : 1;

              return (
                <div key={idx} className="flex flex-col items-center gap-1 sm:gap-1.5 min-w-9 sm:min-w-11">
                  <div className="h-4 flex items-center justify-center">
                    {isWindowStart || isWindowEnd ? (
                      <span className="font-mono-tabular text-[9px] font-semibold uppercase text-accent">
                        {isWindowStart && isWindowEnd
                          ? 'L=R'
                          : isWindowStart
                            ? 'W▸'
                            : '◂W'}
                      </span>
                    ) : null}
                  </div>

                  <motion.div
                    initial={false}
                    animate={{ scale: targetScale, opacity: targetOpacity }}
                    transition={transition}
                    className={cn(
                      'min-w-9 h-9 px-2 sm:min-w-11 sm:h-11 sm:px-2.5 rounded-sm border flex items-center justify-center',
                      'font-mono-tabular text-xs sm:text-sm font-semibold will-change-transform',
                      CELL_STATE_CLASSES[state],
                      inWindow && state === 'default' ? 'ring-1 ring-accent/55 bg-accent/8' : '',
                      inWindow && state !== 'default' ? 'ring-1 ring-accent/45' : ''
                    )}
                  >
                    {String(cell)}
                  </motion.div>

                  <span className="font-mono-tabular text-[10px] text-muted">[{idx}]</span>

                  <div className="min-h-6 flex flex-col items-center gap-0.5">
                    {cellPointers?.map((pointer) => (
                      <span
                        key={pointer.id}
                        className={cn(
                          'inline-flex items-center gap-0.5 font-mono-tabular rounded-xs border px-1.5 py-0.25 text-[10px] font-semibold leading-tight',
                          POINTER_TONE_CLASSES[pointer.tone ?? 'active']
                        )}
                      >
                        <span aria-hidden="true">▲</span>
                        {pointer.label}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {payload.secondaryCells && payload.secondaryCells.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            {payload.secondaryLabel ?? 'Auxiliary Cells'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {payload.secondaryCells.map((val, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center rounded-sm bg-inset border border-hairline px-2.5 py-1 min-w-9"
              >
                <span className="font-mono-tabular text-xs font-semibold text-primary">
                  {String(val)}
                </span>
                <span className="font-mono-tabular text-[9px] text-muted">[{idx}]</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
