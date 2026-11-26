import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { PathfindingGridPayload, SemanticVizState } from '@/types/visualization';

export interface PathfindingGridStageProps {
  payload: PathfindingGridPayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const CELL_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-viz-default-border text-primary',
  active: 'bg-viz-active/18 border-viz-active text-primary',
  compare: 'bg-viz-compare/22 border-viz-compare text-primary shadow-xs',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary',
  found: 'bg-viz-found/22 border-viz-found text-primary shadow-xs',
  sorted: 'bg-viz-sorted/15 border-viz-sorted/65 text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-55',
};

export function PathfindingGridStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: PathfindingGridStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  let wallCount = 0;
  let openCount = 0;
  let closedCount = 0;
  let pathCount = 0;

  for (const cell of payload.cells) {
    if (cell.wall) {
      wallCount++;
      continue;
    }
    const state = cell.state ?? highlights[`${cell.row}-${cell.col}`] ?? 'default';
    if (state === 'active' || state === 'compare') {
      openCount++;
    } else if (state === 'sorted') {
      closedCount++;
    } else if (state === 'found') {
      pathCount++;
    }
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">
          grid: {payload.rows}×{payload.cols}
        </Badge>
        <Badge variant="active">open: {openCount}</Badge>
        <Badge variant="mono">closed: {closedCount}</Badge>
        {pathCount > 0 ? <Badge variant="found">path: {pathCount}</Badge> : null}
        <Badge variant="default">walls: {wallCount}</Badge>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Pathfinding grid stage"
        className="@container/path rounded-md bg-inset border border-hairline p-2.5 sm:p-4 overflow-x-auto"
      >
        <div
          className="grid gap-1 sm:gap-1.5 mx-auto w-full max-w-[640px]"
          style={{
            gridTemplateColumns: `repeat(${payload.cols}, minmax(0, 1fr))`,
          }}
        >
          {payload.cells.map((cell) => {
            const key = `${cell.row}-${cell.col}`;
            const state = cell.state ?? highlights[key] ?? 'default';

            if (cell.wall) {
              return (
                <div
                  key={key}
                  aria-label={`Wall at row ${cell.row} column ${cell.col}`}
                  className="h-8 sm:h-12 md:h-13 rounded-sm border border-strong bg-primary/80 dark:bg-elevated flex items-center justify-center"
                >
                  <span className="hidden @[420px]/path:inline font-mono-tabular text-[9px] uppercase tracking-wider text-canvas/70 dark:text-muted select-none">
                    wall
                  </span>
                </div>
              );
            }

            const isHighlighted = state === 'compare' || state === 'found';
            const targetScale = prefersReducedMotion ? 1 : isHighlighted ? 1.04 : 1;
            const isStart = cell.g === 0 && (state === 'sorted' || state === 'found' || state === 'active');
            const isGoal = cell.h === 0 && (state === 'pivot' || state === 'found');

            return (
              <motion.div
                key={key}
                initial={false}
                animate={{ scale: targetScale }}
                transition={transition}
                className={cn(
                  'h-8 sm:h-12 md:h-13 rounded-sm border px-0.5 sm:px-1.5 py-0.5 sm:py-1 flex flex-col justify-between will-change-transform',
                  CELL_STATE_CLASSES[state]
                )}
              >
                <div className="hidden @[420px]/path:flex items-center justify-between font-mono-tabular text-[9px] leading-none text-muted">
                  <span>{cell.g !== undefined ? `g:${cell.g}` : ''}</span>
                  <span>{cell.h !== undefined ? `h:${cell.h}` : ''}</span>
                </div>

                <div className="flex flex-1 @[420px]/path:flex-initial items-center justify-center font-mono-tabular text-[11px] sm:text-xs font-semibold leading-none">
                  {isStart && state !== 'found'
                    ? 'S'
                    : isGoal && state !== 'found'
                      ? 'G'
                      : cell.f !== undefined
                        ? cell.f
                        : '·'}
                </div>

                <div className="hidden @[420px]/path:flex items-center justify-center font-mono-tabular text-[8px] leading-none text-muted">
                  {isStart ? 'START' : isGoal ? 'GOAL' : `${cell.row},${cell.col}`}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
