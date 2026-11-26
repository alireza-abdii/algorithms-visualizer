import { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { getPlaybackStepTransition } from '@/lib/motion';
import { useIsMobile } from '@/lib/useMediaQuery';
import { cn } from '@/lib/utils';
import type {
  GeometryPlanePayload,
  GeometryPoint,
  SemanticVizState,
} from '@/types/visualization';

export interface GeometryPlaneStageProps {
  payload: GeometryPlanePayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const POINT_STROKE_VAR: Record<SemanticVizState, string> = {
  default: 'var(--viz-default-border)',
  active: 'var(--viz-active)',
  compare: 'var(--viz-compare)',
  swap: 'var(--viz-swap)',
  pivot: 'var(--viz-pivot)',
  found: 'var(--viz-found)',
  sorted: 'var(--viz-sorted)',
  eliminated: 'var(--border-hairline)',
};

const POINT_FILL_VAR: Record<SemanticVizState, string> = {
  default: 'var(--bg-surface)',
  active: 'var(--viz-active)',
  compare: 'var(--viz-compare)',
  swap: 'var(--viz-swap)',
  pivot: 'var(--viz-pivot)',
  found: 'var(--viz-found)',
  sorted: 'var(--viz-sorted)',
  eliminated: 'var(--viz-eliminated)',
};

const POINT_CHIP_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-surface border-hairline text-secondary',
  active: 'bg-viz-active/15 border-viz-active text-primary',
  compare: 'bg-viz-compare/15 border-viz-compare text-primary font-semibold',
  swap: 'bg-viz-swap/15 border-viz-swap text-primary font-semibold',
  pivot: 'bg-viz-pivot/15 border-viz-pivot text-primary font-semibold',
  found: 'bg-viz-found/20 border-viz-found text-primary font-semibold',
  sorted: 'bg-viz-sorted/15 border-viz-sorted text-primary',
  eliminated: 'bg-inset border-hairline text-muted opacity-45',
};

const SVG_WIDTH = 640;
const SVG_HEIGHT = 360;
const PAD_LEFT = 48;
const PAD_RIGHT = 28;
const PAD_TOP = 28;
const PAD_BOTTOM = 40;

function distanceBetween(a: GeometryPoint, b: GeometryPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function GeometryPlaneStage({
  payload,
  highlights,
  playbackSpeed,
  className,
}: GeometryPlaneStageProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const isMobile = useIsMobile();
  const transition = getPlaybackStepTransition(playbackSpeed, prefersReducedMotion);
  const tickFontSize = isMobile ? 12 : 10;
  const labelFontSize = isMobile ? 12.5 : 10;

  const {
    pointMap,
    minX,
    maxX,
    minY,
    maxY,
    mapX,
    mapY,
    xTicks,
    yTicks,
  } = useMemo(() => {
    const map = new Map(payload.points.map((pt) => [pt.id, pt]));
    const xs = payload.points.map((p) => p.x);
    const ys = payload.points.map((p) => p.y);

    if (payload.splitX !== undefined) {
      xs.push(payload.splitX);
    }

    const rawMinX = xs.length > 0 ? Math.min(...xs) : 0;
    const rawMaxX = xs.length > 0 ? Math.max(...xs) : 10;
    const rawMinY = ys.length > 0 ? Math.min(...ys) : 0;
    const rawMaxY = ys.length > 0 ? Math.max(...ys) : 10;

    const spanX = Math.max(4, rawMaxX - rawMinX);
    const spanY = Math.max(4, rawMaxY - rawMinY);

    const loX = rawMinX - spanX * 0.12;
    const hiX = rawMaxX + spanX * 0.12;
    const loY = rawMinY - spanY * 0.14;
    const hiY = rawMaxY + spanY * 0.14;

    const plotW = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
    const plotH = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

    const toSvgX = (x: number) => PAD_LEFT + ((x - loX) / Math.max(1e-6, hiX - loX)) * plotW;
    const toSvgY = (y: number) =>
      SVG_HEIGHT - PAD_BOTTOM - ((y - loY) / Math.max(1e-6, hiY - loY)) * plotH;

    const ticksFor = (lo: number, hi: number, count: number): number[] => {
      const out: number[] = [];
      for (let i = 0; i <= count; i++) {
        out.push(Number((lo + ((hi - lo) * i) / count).toFixed(1)));
      }
      return out;
    };

    return {
      pointMap: map,
      minX: loX,
      maxX: hiX,
      minY: loY,
      maxY: hiY,
      mapX: toSvgX,
      mapY: toSvgY,
      xTicks: ticksFor(loX, hiX, 5),
      yTicks: ticksFor(loY, hiY, 4),
    };
  }, [payload.points, payload.splitX]);

  const activeA = payload.activePair ? pointMap.get(payload.activePair[0]) : undefined;
  const activeB = payload.activePair ? pointMap.get(payload.activePair[1]) : undefined;
  const bestA = payload.bestPair ? pointMap.get(payload.bestPair[0]) : undefined;
  const bestB = payload.bestPair ? pointMap.get(payload.bestPair[1]) : undefined;

  const sameActiveAsBest =
    activeA &&
    activeB &&
    bestA &&
    bestB &&
    ((activeA.id === bestA.id && activeB.id === bestB.id) ||
      (activeA.id === bestB.id && activeB.id === bestA.id));

  const stripRect = useMemo(() => {
    if (
      payload.splitX === undefined ||
      payload.stripWidth === undefined ||
      !Number.isFinite(payload.stripWidth) ||
      payload.stripWidth <= 0
    ) {
      return null;
    }
    const half = payload.stripWidth / 2;
    const clampedLeft = Math.max(minX, payload.splitX - half);
    const clampedRight = Math.min(maxX, payload.splitX + half);
    if (clampedRight <= clampedLeft) {
      return null;
    }
    const x1 = mapX(clampedLeft);
    const x2 = mapX(clampedRight);
    return {
      x: x1,
      width: Math.max(2, x2 - x1),
      top: mapY(maxY),
      height: mapY(minY) - mapY(maxY),
    };
  }, [payload.splitX, payload.stripWidth, minX, maxX, minY, maxY, mapX, mapY]);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="mono">points: {payload.points.length}</Badge>
        {payload.splitX !== undefined ? (
          <Badge variant="pivot">split x = {payload.splitX.toFixed(1)}</Badge>
        ) : null}
        {payload.stripWidth !== undefined && Number.isFinite(payload.stripWidth) ? (
          <Badge variant="active">2δ strip = {payload.stripWidth.toFixed(2)}</Badge>
        ) : null}
        {payload.minDistance !== undefined && Number.isFinite(payload.minDistance) ? (
          <Badge variant="found">
            minDist δ = {payload.minDistance.toFixed(3)}
            {payload.bestPair ? ` (${payload.bestPair[0]}–${payload.bestPair[1]})` : ''}
          </Badge>
        ) : null}
        {activeA && activeB && !sameActiveAsBest ? (
          <Badge variant="compare">
            probe ({activeA.id}, {activeB.id}) = {distanceBetween(activeA, activeB).toFixed(3)}
          </Badge>
        ) : null}
      </div>

      <div className="rounded-md bg-inset border border-hairline p-2 sm:p-3 overflow-hidden">
        <svg
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full h-auto max-h-[380px] select-none"
          role="img"
          aria-label="2D Cartesian plane showing points, divide line, 2-delta strip, and closest pair"
        >
          {/* Grid lines & axes */}
          {xTicks.map((tx, idx) => {
            const sx = mapX(tx);
            return (
              <g key={`xt-${idx}`}>
                <line
                  x1={sx}
                  y1={PAD_TOP}
                  x2={sx}
                  y2={SVG_HEIGHT - PAD_BOTTOM}
                  stroke="var(--border-hairline)"
                  strokeWidth={1}
                />
                <text
                  x={sx}
                  y={SVG_HEIGHT - PAD_BOTTOM + 16}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize={tickFontSize}
                  className="font-mono-tabular"
                >
                  {Number.isInteger(tx) ? tx : tx.toFixed(1)}
                </text>
              </g>
            );
          })}

          {yTicks.map((ty, idx) => {
            const sy = mapY(ty);
            return (
              <g key={`yt-${idx}`}>
                <line
                  x1={PAD_LEFT}
                  y1={sy}
                  x2={SVG_WIDTH - PAD_RIGHT}
                  y2={sy}
                  stroke="var(--border-hairline)"
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 8}
                  y={sy + 3}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize={tickFontSize}
                  className="font-mono-tabular"
                >
                  {Number.isInteger(ty) ? ty : ty.toFixed(1)}
                </text>
              </g>
            );
          })}

          <rect
            x={PAD_LEFT}
            y={PAD_TOP}
            width={SVG_WIDTH - PAD_LEFT - PAD_RIGHT}
            height={SVG_HEIGHT - PAD_TOP - PAD_BOTTOM}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth={1}
            rx={4}
          />

          {/* Translucent 2δ center strip */}
          {stripRect ? (
            <g>
              <rect
                x={stripRect.x}
                y={stripRect.top}
                width={stripRect.width}
                height={stripRect.height}
                fill="color-mix(in srgb, var(--viz-pivot) 14%, transparent)"
                stroke="var(--viz-pivot)"
                strokeOpacity={0.45}
                strokeDasharray="4 4"
                strokeWidth={1.2}
              />
            </g>
          ) : null}

          {/* Vertical x-midpoint split line */}
          {payload.splitX !== undefined ? (
            <g>
              <line
                x1={mapX(payload.splitX)}
                y1={PAD_TOP}
                x2={mapX(payload.splitX)}
                y2={SVG_HEIGHT - PAD_BOTTOM}
                stroke="var(--viz-pivot)"
                strokeWidth={1.75}
                strokeDasharray="6 4"
              />
              <rect
                x={mapX(payload.splitX) - 28}
                y={PAD_TOP - 20}
                width={56}
                height={16}
                rx={4}
                fill="var(--bg-surface)"
                stroke="var(--viz-pivot)"
                strokeWidth={1}
              />
              <text
                x={mapX(payload.splitX)}
                y={PAD_TOP - 9}
                textAnchor="middle"
                fill="var(--viz-pivot)"
                fontSize={10}
                fontWeight={600}
                className="font-mono-tabular"
              >
                x = {payload.splitX}
              </text>
            </g>
          ) : null}

          {/* Best closest pair chord */}
          {bestA && bestB ? (
            <g>
              <line
                x1={mapX(bestA.x)}
                y1={mapY(bestA.y)}
                x2={mapX(bestB.x)}
                y2={mapY(bestB.y)}
                stroke="var(--viz-found)"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <g
                transform={`translate(${(mapX(bestA.x) + mapX(bestB.x)) / 2}, ${
                  (mapY(bestA.y) + mapY(bestB.y)) / 2 - 10
                })`}
              >
                <rect
                  x={-26}
                  y={-9}
                  width={52}
                  height={16}
                  rx={4}
                  fill="var(--bg-surface)"
                  stroke="var(--viz-found)"
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={2}
                  textAnchor="middle"
                  fill="var(--viz-found)"
                  fontSize={10}
                  fontWeight={700}
                  className="font-mono-tabular"
                >
                  δ={distanceBetween(bestA, bestB).toFixed(2)}
                </text>
              </g>
            </g>
          ) : null}

          {/* Active candidate pair probe chord */}
          {activeA && activeB && !sameActiveAsBest ? (
            <g>
              <line
                x1={mapX(activeA.x)}
                y1={mapY(activeA.y)}
                x2={mapX(activeB.x)}
                y2={mapY(activeB.y)}
                stroke="var(--viz-compare)"
                strokeWidth={2}
                strokeDasharray="5 3"
                strokeLinecap="round"
              />
            </g>
          ) : null}

          {/* Plotted points */}
          {payload.points.map((pt) => {
            const state = highlights[pt.id] ?? pt.state ?? 'default';
            const sx = mapX(pt.x);
            const sy = mapY(pt.y);
            const isHighlighted = state !== 'default' && state !== 'eliminated';
            const radius = isHighlighted ? (isMobile ? 8.5 : 7.5) : isMobile ? 6.5 : 5.5;
            const labelAbove = sy > PAD_TOP + 22;

            return (
              <g key={pt.id}>
                <motion.circle
                  cx={sx}
                  cy={sy}
                  r={radius}
                  initial={false}
                  animate={{
                    opacity: state === 'eliminated' ? 0.35 : 1,
                    scale: !prefersReducedMotion && isHighlighted ? 1.12 : 1,
                  }}
                  transition={transition}
                  style={{ transformOrigin: `${sx}px ${sy}px` }}
                  fill={POINT_FILL_VAR[state]}
                  stroke={POINT_STROKE_VAR[state]}
                  strokeWidth={2}
                />
                <text
                  x={sx}
                  y={labelAbove ? sy - 11 : sy + 18}
                  textAnchor="middle"
                  fill={state === 'eliminated' ? 'var(--text-muted)' : 'var(--text-primary)'}
                  opacity={state === 'eliminated' ? 0.45 : 1}
                  fontSize={labelFontSize}
                  fontWeight={isHighlighted ? 700 : 500}
                  className="font-mono-tabular pointer-events-none"
                >
                  {pt.id} ({pt.x},{pt.y})
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Point roster */}
      <div className="flex flex-wrap gap-1.5">
        {payload.points.map((pt) => {
          const state = highlights[pt.id] ?? pt.state ?? 'default';
          return (
            <span
              key={pt.id}
              className={cn(
                'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 font-mono-tabular text-[11px] transition-colors',
                POINT_CHIP_CLASSES[state]
              )}
            >
              <span>{pt.id}:</span>
              <span>
                ({pt.x}, {pt.y})
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
