import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { PointerMarker, SemanticVizState, StringPatternPayload } from '@/types/visualization';

export interface StringPatternStageProps {
  payload: StringPatternPayload;
  highlights: Record<string | number, SemanticVizState>;
  pointers?: readonly PointerMarker[];
  playbackSpeed: number;
  className?: string;
}

const CHAR_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-viz-default-border text-primary',
  active: 'bg-viz-active/18 border-viz-active text-primary shadow-xs',
  compare: 'bg-viz-compare/18 border-viz-compare text-primary shadow-xs',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary shadow-xs',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary shadow-xs',
  found: 'bg-viz-found/20 border-viz-found text-primary shadow-xs',
  sorted: 'bg-viz-sorted/18 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-45',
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

export function StringPatternStage({
  payload,
  highlights,
  pointers,
  playbackSpeed,
  className,
}: StringPatternStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const textChars = Array.from(payload.text);
  const patternChars = Array.from(payload.pattern);
  const pointerMap = groupPointers(pointers);
  const matchSet = new Set(payload.matchIndices ?? []);
  const zBox = payload.zBox;
  const hashInfo = payload.hashInfo;

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || payload.offset < 0) {
      return;
    }
    const cellStep = 38;
    const focusX = Math.max(0, payload.offset * cellStep - container.clientWidth * 0.25);
    container.scrollTo({
      left: focusX,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [payload.offset, prefersReducedMotion]);

  const isCellInsideMatch = (idx: number) => {
    for (const start of matchSet) {
      if (idx >= start && idx < start + patternChars.length) {
        return true;
      }
    }
    return false;
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">n = {textChars.length}</Badge>
        <Badge variant="mono">m = {patternChars.length}</Badge>
        {payload.offset >= 0 ? (
          <Badge variant="active">shift = {payload.offset}</Badge>
        ) : (
          <Badge variant="pivot">preprocessing</Badge>
        )}
        {zBox ? (
          <Badge variant="pivot">
            Z-box = [{zBox[0]}..{zBox[1]}]
          </Badge>
        ) : null}
        {hashInfo ? (
          <>
            <Badge variant="mono">pHash = {hashInfo.patternHash}</Badge>
            <Badge variant={hashInfo.patternHash === hashInfo.windowHash ? 'found' : 'compare'}>
              tHash = {hashInfo.windowHash}
            </Badge>
            <Badge variant="default">mod {hashInfo.modulus}</Badge>
          </>
        ) : null}
        {payload.matchIndices && payload.matchIndices.length > 0 ? (
          <Badge variant="found">matches: [{payload.matchIndices.join(', ')}]</Badge>
        ) : null}
      </div>

      <section
        ref={scrollContainerRef}
        tabIndex={0}
        aria-label="String alignment track"
        className="rounded-md bg-inset border border-hairline px-3 py-4 sm:px-4 sm:py-5 overflow-x-auto space-y-3"
      >
        <div className="inline-flex flex-col gap-2 min-w-max">
          {/* Row 1: Text indices + characters */}
          <div className="flex items-end gap-1 sm:gap-1.5">
            <span className="w-11 sm:w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted pb-2">
              Text
            </span>
            {textChars.map((ch, idx) => {
              const explicit = highlights[idx];
              const state = explicit ?? (isCellInsideMatch(idx) ? 'sorted' : 'default');
              const inZBox = zBox !== undefined && idx >= zBox[0] && idx <= zBox[1];
              const targetScale = prefersReducedMotion
                ? 1
                : state === 'compare' || state === 'found' || state === 'swap'
                  ? 1.05
                  : 1;

              return (
                <div key={idx} className="w-8 sm:w-9 flex flex-col items-center gap-1">
                  <span className="font-mono-tabular text-[9px] text-muted">[{idx}]</span>
                  <motion.div
                    initial={false}
                    animate={{ scale: targetScale }}
                    transition={transition}
                    className={cn(
                      'w-8 h-8 sm:w-9 sm:h-9 rounded-sm border flex items-center justify-center font-mono-tabular text-xs sm:text-sm font-semibold will-change-transform',
                      CHAR_STATE_CLASSES[state],
                      inZBox ? 'ring-1 ring-viz-pivot/60' : ''
                    )}
                  >
                    {ch === ' ' ? '␣' : ch}
                  </motion.div>
                </div>
              );
            })}
          </div>

          {/* Row 2: Shifted pattern alignment */}
          {payload.offset >= 0 ? (
            <div className="flex items-start gap-1 sm:gap-1.5">
              <span className="w-11 sm:w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted pt-2">
                Pattern
              </span>
              {Array.from({ length: payload.offset }).map((_, spacerIdx) => (
                <div key={`sp-${spacerIdx}`} className="w-8 sm:w-9 shrink-0" aria-hidden="true" />
              ))}
              {patternChars.map((ch, pIdx) => {
                const state = highlights[`p-${pIdx}`] ?? 'default';
                return (
                  <div key={`p-${pIdx}`} className="w-8 sm:w-9 flex flex-col items-center gap-1">
                    <motion.div
                      initial={false}
                      animate={{
                        scale: prefersReducedMotion
                          ? 1
                          : state === 'compare' || state === 'found'
                            ? 1.05
                            : 1,
                      }}
                      transition={transition}
                      className={cn(
                        'w-8 h-8 sm:w-9 sm:h-9 rounded-sm border flex items-center justify-center font-mono-tabular text-xs sm:text-sm font-semibold will-change-transform',
                        CHAR_STATE_CLASSES[state]
                      )}
                    >
                      {ch === ' ' ? '␣' : ch}
                    </motion.div>
                    <span className="font-mono-tabular text-[9px] text-muted">p[{pIdx}]</span>
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Row 3: Column pointer markers */}
          {pointers && pointers.length > 0 ? (
            <div className="flex items-start gap-1 sm:gap-1.5 pt-0.5">
              <span className="w-11 sm:w-14 shrink-0" aria-hidden="true" />
              {textChars.map((_, idx) => {
                const colPointers = pointerMap.get(idx);
                return (
                  <div
                    key={`ptr-${idx}`}
                    className="w-8 sm:w-9 min-h-5 flex flex-col items-center gap-0.5"
                  >
                    {colPointers?.map((pointer) => (
                      <span
                        key={pointer.id}
                        className={cn(
                          'inline-flex items-center gap-0.5 font-mono-tabular rounded-xs border px-1 py-0.25 text-[9px] font-semibold leading-tight',
                          POINTER_TONE_CLASSES[pointer.tone ?? 'active']
                        )}
                      >
                        ▲{pointer.label}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {payload.auxiliaryArray && payload.auxiliaryArray.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            {payload.auxiliaryLabel ?? 'Auxiliary Table'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {payload.auxiliaryArray.map((val, idx) => {
              const auxState = highlights[`aux-${idx}`] ?? 'default';
              const patChar = patternChars[idx];
              return (
                <div
                  key={idx}
                  className={cn(
                    'flex flex-col items-center rounded-sm border px-2.5 py-1 min-w-10 font-mono-tabular',
                    CHAR_STATE_CLASSES[auxState]
                  )}
                >
                  {patChar !== undefined &&
                  payload.auxiliaryArray!.length === patternChars.length ? (
                    <span className="text-[10px] text-muted">{patChar}</span>
                  ) : null}
                  <span className="text-xs font-semibold">{val}</span>
                  <span className="text-[9px] text-muted">[{idx}]</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
