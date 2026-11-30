import { ArrowDown, ArrowLeftRight, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { LinearStructurePayload, SemanticVizState } from '@/types/visualization';

export interface LinearStructureStageProps {
  payload: LinearStructurePayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const ITEM_STATE_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-viz-default-border text-primary',
  active: 'bg-viz-active/18 border-viz-active text-primary shadow-xs',
  compare: 'bg-viz-compare/18 border-viz-compare text-primary shadow-xs',
  swap: 'bg-viz-swap/18 border-viz-swap text-primary shadow-xs',
  pivot: 'bg-viz-pivot/18 border-viz-pivot text-primary shadow-xs',
  found: 'bg-viz-found/20 border-viz-found text-primary shadow-xs',
  sorted: 'bg-viz-sorted/18 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-45',
};

export function LinearStructureStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: LinearStructureStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);
  const isStack = payload.structure === 'stack';
  const isDoubly = payload.structure === 'doubly-linked-list';
  const isLinked = isDoubly || payload.structure === 'singly-linked-list';

  const stackDisplayItems = isStack ? [...payload.items].reverse() : payload.items;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">size = {payload.items.length}</Badge>
        <Badge variant="active">{payload.structure}</Badge>
        {payload.headLabel ? <Badge variant="mono">{payload.headLabel}</Badge> : null}
        {payload.tailLabel ? <Badge variant="mono">{payload.tailLabel}</Badge> : null}
        {payload.operationResult ? (
          <Badge variant="found">result: {payload.operationResult}</Badge>
        ) : null}
      </div>

      {isStack ? (
        <div className="rounded-md bg-inset border border-hairline px-4 py-5 flex flex-col items-center justify-center min-h-64">
          <div className="flex items-center gap-1 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-muted mb-2">
            <ArrowDown className="size-3 text-accent" strokeWidth={2} aria-hidden="true" />
            <span>Top of Stack (LIFO Push / Pop)</span>
          </div>

          <div className="w-full max-w-xs min-h-44 rounded-b-lg border-x-2 border-b-2 border-strong bg-surface/55 px-3 pt-4 pb-3 flex flex-col justify-end gap-2">
            {stackDisplayItems.length === 0 ? (
              <div className="py-10 text-center font-mono-tabular text-xs text-muted">
                [ Empty Stack Chamber ]
              </div>
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                {stackDisplayItems.map((item, renderIdx) => {
                  const stackIndex = payload.items.length - 1 - renderIdx;
                  const isTop = renderIdx === 0;
                  const state =
                    item.state ?? highlights[stackIndex] ?? highlights[item.id] ?? 'default';

                  return (
                    <motion.div
                      key={item.id}
                      layout={!prefersReducedMotion}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
                      transition={transition}
                      className={cn(
                        'rounded-sm border px-3 py-2 flex items-center justify-between gap-2 will-change-transform',
                        ITEM_STATE_CLASSES[state]
                      )}
                    >
                      <span className="font-mono-tabular text-[10px] text-muted">
                        [{stackIndex}]
                      </span>
                      <span className="font-mono-tabular text-sm font-semibold">
                        {String(item.value)}
                      </span>
                      <span
                        className={cn(
                          'font-mono-tabular text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-xs',
                          isTop
                            ? 'bg-accent/15 text-accent border border-accent/35'
                            : 'text-transparent select-none'
                        )}
                      >
                        TOP
                      </span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>

          <span className="mt-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-muted">
            Base Floor
          </span>
        </div>
      ) : (
        <section
          tabIndex={0}
          aria-label={`${payload.structure} nodes`}
          className="rounded-md bg-inset border border-hairline px-3 py-6 sm:px-4 sm:py-8 overflow-x-auto min-h-48 sm:min-h-56 flex items-center"
        >
          {payload.items.length === 0 ? (
            <div className="w-full text-center font-mono-tabular text-xs text-muted">
              {isLinked ? 'HEAD → NULL (Empty List)' : 'Empty Container (FRONT = REAR)'}
            </div>
          ) : (
            <div className="flex items-center gap-2 mx-auto min-w-max">
              <AnimatePresence mode="popLayout" initial={false}>
                {payload.items.map((item, idx) => {
                  const state = item.state ?? highlights[idx] ?? highlights[item.id] ?? 'default';
                  const isFirst = idx === 0;
                  const isLast = idx === payload.items.length - 1;

                  return (
                    <motion.div
                      key={item.id}
                      layout={!prefersReducedMotion}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
                      transition={transition}
                      className="flex items-center gap-2 will-change-transform"
                    >
                      <div className="flex flex-col items-center gap-1">
                        <div className="h-4 flex items-center gap-1">
                          {isFirst ? (
                            <span className="font-mono-tabular text-[9px] font-semibold uppercase text-accent">
                              {isLinked ? 'HEAD' : 'FRONT'}
                            </span>
                          ) : null}
                          {isLast ? (
                            <span className="font-mono-tabular text-[9px] font-semibold uppercase text-viz-pivot">
                              {isLinked ? 'TAIL' : 'REAR'}
                            </span>
                          ) : null}
                        </div>

                        <div
                          className={cn(
                            'rounded-sm border min-w-16 px-3 py-2 flex flex-col items-center justify-center',
                            ITEM_STATE_CLASSES[state]
                          )}
                        >
                          <span className="font-mono-tabular text-sm font-semibold">
                            {String(item.value)}
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5 font-mono-tabular text-[9px] text-muted">
                            {item.prevLabel ? <span>p:{item.prevLabel}</span> : null}
                            <span>[{idx}]</span>
                            {item.nextLabel ? <span>n:{item.nextLabel}</span> : null}
                          </div>
                        </div>
                      </div>

                      {!isLast ? (
                        isDoubly ? (
                          <ArrowLeftRight
                            className="size-4 text-muted shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowRight
                            className="size-4 text-muted shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )
                      ) : isLinked ? (
                        <div className="flex items-center gap-1.5">
                          <ArrowRight
                            className="size-4 text-muted shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span className="font-mono-tabular text-xs font-semibold text-muted rounded-xs border border-hairline bg-surface px-2 py-1">
                            NULL
                          </span>
                        </div>
                      ) : null}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
