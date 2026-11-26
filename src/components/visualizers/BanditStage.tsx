import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { BanditPayload, SemanticVizState } from '@/types/visualization';

export interface BanditStageProps {
  payload: BanditPayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

export function BanditStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: BanditStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);

  const isExplore = payload.mode === 'explore';

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">trial #{payload.trial}</Badge>
        <Badge variant="mono">ε = {payload.epsilon.toFixed(2)}</Badge>
        <Badge variant={isExplore ? 'compare' : 'found'}>
          mode: {isExplore ? 'EXPLORE (random)' : 'EXPLOIT (argmax)'}
        </Badge>
        {payload.selectedArm >= 0 ? (
          <>
            <Badge variant="active">arm #{payload.selectedArm}</Badge>
            <Badge variant={payload.reward > 0 ? 'found' : 'default'}>
              reward = {payload.reward}
            </Badge>
          </>
        ) : null}
      </div>

      <div className="rounded-md bg-inset border border-hairline p-2.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {payload.arms.map((arm) => {
            const isSelected = arm.id === payload.selectedArm;
            const state =
              highlights[arm.id] ??
              (isSelected ? (payload.reward > 0 ? 'found' : 'compare') : 'default');

            const cardBorder =
              state === 'found'
                ? 'border-viz-found bg-viz-found/10'
                : state === 'compare'
                  ? 'border-viz-compare bg-viz-compare/10'
                  : state === 'active'
                    ? 'border-viz-active bg-viz-active/10'
                    : 'border-hairline bg-surface';

            const truePct = Math.max(0, Math.min(1, arm.trueProb));
            const estPct = Math.max(0, Math.min(1, arm.estimatedValue));

            return (
              <motion.div
                key={arm.id}
                initial={false}
                animate={{ scale: prefersReducedMotion ? 1 : isSelected ? 1.03 : 1 }}
                transition={transition}
                className={cn(
                  'rounded-md border p-3.5 space-y-3 will-change-transform transition-colors',
                  cardBorder
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-sm font-semibold text-primary">
                    Arm {arm.id}
                  </span>
                  <Badge variant={isSelected ? 'active' : 'mono'}>pulls: {arm.pullCount}</Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                    <span className="text-muted">Estimated Q̂</span>
                    <span className="font-semibold text-primary">
                      {arm.estimatedValue.toFixed(3)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-inset border border-hairline overflow-hidden">
                    <div
                      className={cn(
                        'h-full w-full origin-left transition-transform duration-200',
                        state === 'found' ? 'bg-viz-found' : 'bg-accent'
                      )}
                      style={{ transform: `scaleX(${estPct})` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                    <span className="text-muted">True Prob p*</span>
                    <span className="font-semibold text-secondary">
                      {arm.trueProb.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-inset border border-hairline overflow-hidden">
                    <div
                      className="h-full w-full origin-left bg-viz-pivot/75"
                      style={{ transform: `scaleX(${truePct})` }}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
