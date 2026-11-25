import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { MatrixGridPayload, SemanticVizState } from '@/types/visualization';

export interface MatrixGridStageProps {
  payload: MatrixGridPayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const CELL_TONE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-hairline text-primary',
  active: 'bg-viz-active/18 border-viz-active text-primary font-semibold',
  compare: 'bg-viz-compare/18 border-viz-compare text-primary font-semibold',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary font-semibold',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary font-semibold',
  found: 'bg-viz-found/20 border-viz-found text-primary font-semibold',
  sorted: 'bg-viz-sorted/18 border-viz-sorted text-primary font-semibold',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-40',
};

const ARROW_GLYPHS: Record<'diag' | 'up' | 'left', string> = {
  diag: '↖',
  up: '↑',
  left: '←',
};

export function MatrixGridStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: MatrixGridStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const summaryEntries = payload.summary ? Object.entries(payload.summary) : [];

  return (
    <div className={cn('space-y-4', className)}>
      {summaryEntries.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {summaryEntries.map(([key, value]) => (
            <Badge key={key} variant="mono">
              {key}: {String(value)}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="space-y-4">
        {payload.tables.map((table) => {
          const hasColHeaders = Boolean(table.colHeaders && table.colHeaders.length > 0);
          const hasRowHeaders = Boolean(table.rowHeaders && table.rowHeaders.length > 0);

          return (
            <div
              key={table.id}
              className="rounded-md bg-inset border border-hairline p-3.5 space-y-2.5 overflow-x-auto"
            >
              <div className="text-xs font-semibold uppercase tracking-[0.06em] text-secondary">
                {table.label}
              </div>

              <table className="border-separate border-spacing-1 mx-auto">
                {hasColHeaders ? (
                  <thead>
                    <tr>
                      {hasRowHeaders ? <th className="w-8" /> : null}
                      {table.colHeaders?.map((header, colIdx) => (
                        <th
                          key={colIdx}
                          className="font-mono-tabular text-[11px] font-semibold text-muted px-2 py-1 text-center"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                ) : null}

                <tbody>
                  {table.cells.map((row, rowIdx) => (
                    <tr key={rowIdx}>
                      {hasRowHeaders ? (
                        <th
                          scope="row"
                          className="font-mono-tabular text-[11px] font-semibold text-muted pr-2 text-right"
                        >
                          {table.rowHeaders?.[rowIdx] ?? rowIdx}
                        </th>
                      ) : null}

                      {row.map((cellValue, colIdx) => {
                        const coordKey = `${rowIdx},${colIdx}`;
                        const state =
                          table.cellStates?.[coordKey] ?? highlights[coordKey] ?? 'default';
                        const arrow = table.arrows?.[coordKey];
                        const isEmphasized =
                          !prefersReducedMotion &&
                          (state === 'active' || state === 'found' || state === 'compare');

                        return (
                          <td key={colIdx} className="p-0">
                            <motion.div
                              initial={false}
                              animate={{
                                scale: isEmphasized ? 1.04 : 1,
                                opacity: state === 'eliminated' ? 0.38 : 1,
                              }}
                              transition={transition}
                              className={cn(
                                'relative min-w-10 h-10 px-2 rounded-sm border flex items-center justify-center',
                                'font-mono-tabular text-xs will-change-transform',
                                CELL_TONE_CLASSES[state]
                              )}
                            >
                              {arrow ? (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-1 top-0.5 text-[9px] text-accent leading-none"
                                >
                                  {ARROW_GLYPHS[arrow]}
                                </span>
                              ) : null}
                              <span>{String(cellValue)}</span>
                            </motion.div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </div>
  );
}
