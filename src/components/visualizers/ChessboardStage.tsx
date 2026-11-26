import { Crown } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { ChessboardPayload, SemanticVizState } from '@/types/visualization';

export interface ChessboardStageProps {
  payload: ChessboardPayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const QUEEN_TONE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-viz-default text-primary border-viz-default-border',
  active: 'bg-viz-active/22 text-viz-active border-viz-active',
  compare: 'bg-viz-compare/22 text-viz-compare border-viz-compare',
  swap: 'bg-viz-swap/24 text-viz-swap border-viz-swap',
  pivot: 'bg-viz-pivot/22 text-viz-pivot border-viz-pivot',
  found: 'bg-viz-found/24 text-viz-found border-viz-found',
  sorted: 'bg-viz-sorted/22 text-viz-sorted border-viz-sorted',
  eliminated: 'bg-viz-eliminated text-muted border-hairline opacity-45',
};

const CELL_RING_CLASSES: Record<SemanticVizState, string> = {
  default: '',
  active: 'ring-2 ring-inset ring-viz-active/80 bg-viz-active/14',
  compare: 'ring-2 ring-inset ring-viz-compare/80 bg-viz-compare/14',
  swap: 'ring-2 ring-inset ring-viz-swap/85 bg-viz-swap/18',
  pivot: 'ring-2 ring-inset ring-viz-pivot/80 bg-viz-pivot/14',
  found: 'ring-2 ring-inset ring-viz-found/85 bg-viz-found/16',
  sorted: 'ring-2 ring-inset ring-viz-sorted/80 bg-viz-sorted/14',
  eliminated: 'opacity-45',
};

export function ChessboardStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: ChessboardStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const n = Math.max(1, payload.size);
  const attackedSet = new Set(payload.attackedCells ?? []);
  const queenMap = new Map(payload.queens.map((q) => [`${q.row},${q.col}`, q]));

  const hasConflict = payload.queens.some((q) => q.state === 'swap');
  const isSolved = payload.queens.length === n && payload.queens.every((q) => q.state === 'found');
  const tileSizeClass = n <= 5 ? 'w-12 h-12 sm:w-14 sm:h-14' : n <= 6 ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-8 h-8 sm:w-10 sm:h-10';
  const crownSizeClass = n <= 6 ? 'size-5 sm:size-6' : 'size-4 sm:size-5';

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">board: {n} × {n}</Badge>
        <Badge variant={isSolved ? 'found' : 'active'}>
          queens: {payload.queens.length} / {n}
        </Badge>
        <Badge variant="mono">threatened cells: {attackedSet.size}</Badge>
        {hasConflict ? <Badge variant="swap">conflict / backtracking</Badge> : null}
        {isSolved ? <Badge variant="found">valid solution</Badge> : null}
      </div>

      <div className="rounded-md bg-inset border border-hairline p-4 flex flex-col items-center justify-center overflow-x-auto">
        <div className="inline-flex flex-col gap-1">
          <div className="flex items-center gap-1 pl-6">
            {Array.from({ length: n }, (_, c) => (
              <div
                key={`col-${c}`}
                className={cn(
                  'font-mono-tabular text-[10px] font-semibold text-muted text-center',
                  tileSizeClass.split(' ')[0]
                )}
              >
                c{c}
              </div>
            ))}
          </div>

          {Array.from({ length: n }, (_, r) => (
            <div key={`row-${r}`} className="flex items-center gap-1">
              <span className="w-5 font-mono-tabular text-[10px] font-semibold text-muted text-right pr-1">
                r{r}
              </span>

              {Array.from({ length: n }, (_, c) => {
                const key = `${r},${c}`;
                const isDarkTile = (r + c) % 2 === 1;
                const queen = queenMap.get(key);
                const cellHighlight = highlights[key];
                const isAttacked = attackedSet.has(key);

                return (
                  <div
                    key={key}
                    aria-label={`Row ${r} Column ${c}${queen ? ' Queen' : isAttacked ? ' Attacked' : ''}`}
                    className={cn(
                      'relative rounded-xs border flex items-center justify-center transition-colors',
                      tileSizeClass,
                      isDarkTile
                        ? 'bg-elevated border-hairline'
                        : 'bg-surface border-hairline',
                      cellHighlight ? CELL_RING_CLASSES[cellHighlight] : '',
                      !queen && !cellHighlight && isAttacked
                        ? 'bg-viz-compare/10 border-viz-compare/30'
                        : ''
                    )}
                  >
                    {!queen && isAttacked ? (
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-viz-compare/55"
                      />
                    ) : null}

                    {queen ? (
                      <motion.div
                        initial={prefersReducedMotion ? false : { scale: 0.85, opacity: 0.4 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={transition}
                        className={cn(
                          'flex items-center justify-center rounded-sm border p-1.5 shadow-xs will-change-transform',
                          QUEEN_TONE_CLASSES[queen.state]
                        )}
                      >
                        <Crown className={crownSizeClass} strokeWidth={2} aria-hidden="true" />
                      </motion.div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {payload.queens.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {payload.queens.map((q) => (
            <Badge key={`${q.row}-${q.col}`} variant={q.state === 'swap' ? 'swap' : q.state === 'found' ? 'found' : 'mono'}>
              Q(r{q.row}, c{q.col})
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}
