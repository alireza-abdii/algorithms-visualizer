import { Maximize2, Move, ZoomIn, ZoomOut } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { clamp, cn } from '@/lib/utils';
import type { GraphTreePayload, SemanticVizState } from '@/types/visualization';

export interface GraphTreeCanvasProps {
  payload: GraphTreePayload;
  highlights: Record<string | number, SemanticVizState>;
  playbackSpeed: number;
  className?: string;
}

const NODE_RADIUS = 22;

const NODE_STROKE_VAR: Record<SemanticVizState, string> = {
  default: 'var(--viz-default-border)',
  active: 'var(--viz-active)',
  compare: 'var(--viz-compare)',
  swap: 'var(--viz-swap)',
  pivot: 'var(--viz-pivot)',
  found: 'var(--viz-found)',
  sorted: 'var(--viz-sorted)',
  eliminated: 'var(--border-hairline)',
};

const NODE_FILL_VAR: Record<SemanticVizState, string> = {
  default: 'var(--bg-surface)',
  active: 'color-mix(in srgb, var(--viz-active) 18%, var(--bg-surface))',
  compare: 'color-mix(in srgb, var(--viz-compare) 18%, var(--bg-surface))',
  swap: 'color-mix(in srgb, var(--viz-swap) 18%, var(--bg-surface))',
  pivot: 'color-mix(in srgb, var(--viz-pivot) 18%, var(--bg-surface))',
  found: 'color-mix(in srgb, var(--viz-found) 20%, var(--bg-surface))',
  sorted: 'color-mix(in srgb, var(--viz-sorted) 18%, var(--bg-surface))',
  eliminated: 'var(--viz-eliminated)',
};

const EDGE_STROKE_VAR: Record<SemanticVizState, string> = {
  default: 'var(--border-strong)',
  active: 'var(--viz-active)',
  compare: 'var(--viz-compare)',
  swap: 'var(--viz-swap)',
  pivot: 'var(--viz-pivot)',
  found: 'var(--viz-found)',
  sorted: 'var(--viz-sorted)',
  eliminated: 'var(--border-hairline)',
};

export function GraphTreeCanvas({
  payload,
  highlights,
  playbackSpeed,
  className,
}: GraphTreeCanvasProps) {
  const markerBaseId = useId().replace(/:/g, '');
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const panLayerRef = useRef<HTMLDivElement | null>(null);

  const panRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchBaseRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const [zoomPct, setZoomPct] = useState(100);
  const [isDragging, setIsDragging] = useState(false);
  const [panLocked, setPanLocked] = useState(false);

  const applyTransform = () => {
    const layer = panLayerRef.current;
    if (!layer) {
      return;
    }
    const { x, y } = panRef.current;
    const z = zoomRef.current;
    layer.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
  };

  const adjustZoom = (delta: number) => {
    zoomRef.current = clamp(Number((zoomRef.current + delta).toFixed(2)), 0.5, 2.2);
    setZoomPct(Math.round(zoomRef.current * 100));
    applyTransform();
  };

  const resetView = () => {
    panRef.current = { x: 0, y: 0 };
    zoomRef.current = 1;
    setZoomPct(100);
    applyTransform();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    // Multi-touch pinch-zoom always takes priority on touch screens
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(
        (pts[0]?.x ?? 0) - (pts[1]?.x ?? 0),
        (pts[0]?.y ?? 0) - (pts[1]?.y ?? 0)
      );
      pinchBaseRef.current = { dist: Math.max(1, dist), zoom: zoomRef.current };
      dragRef.current.active = false;
      return;
    }

    // On touch screens without panLocked, let single-finger vertical swipe scroll the page cleanly
    if (event.pointerType === 'touch' && !panLocked) {
      return;
    }

    dragRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      origX: panRef.current.x,
      origY: panRef.current.y,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (pointersRef.current.size === 2 && pinchBaseRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(
        (pts[0]?.x ?? 0) - (pts[1]?.x ?? 0),
        (pts[0]?.y ?? 0) - (pts[1]?.y ?? 0)
      );
      const scaleRatio = dist / pinchBaseRef.current.dist;
      zoomRef.current = clamp(
        Number((pinchBaseRef.current.zoom * scaleRatio).toFixed(2)),
        0.5,
        2.2
      );
      setZoomPct(Math.round(zoomRef.current * 100));
      applyTransform();
      return;
    }

    if (!dragRef.current.active) {
      return;
    }
    panRef.current = {
      x: dragRef.current.origX + (event.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (event.clientY - dragRef.current.startY),
    };
    applyTransform();
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) {
      pinchBaseRef.current = null;
    }
    if (!dragRef.current.active) {
      return;
    }
    dragRef.current.active = false;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const { viewBox, nodeMap } = useMemo(() => {
    const map = new Map(payload.nodes.map((node) => [node.id, node]));
    if (payload.nodes.length === 0) {
      return { viewBox: '0 0 320 200', nodeMap: map };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const node of payload.nodes) {
      if (node.x < minX) minX = node.x;
      if (node.x > maxX) maxX = node.x;
      if (node.y < minY) minY = node.y;
      if (node.y > maxY) maxY = node.y;
    }

    const padX = 64;
    const padY = 56;
    const width = Math.max(240, maxX - minX + padX * 2);
    const height = Math.max(180, maxY - minY + padY * 2);

    return {
      viewBox: `${minX - padX} ${minY - padY} ${width} ${height}`,
      nodeMap: map,
    };
  }, [payload.nodes]);

  const distanceEntries = payload.distanceTable ? Object.entries(payload.distanceTable) : [];
  const transitionDuration = `${Math.max(80, Math.round(200 / clamp(playbackSpeed, 0.25, 4)))}ms`;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="relative rounded-md bg-inset border border-hairline overflow-hidden">
        <div className="absolute right-2 top-2 z-10 flex items-center gap-0.5 sm:gap-1 rounded-md bg-surface/90 backdrop-blur-xs border border-hairline p-1">
          <Button
            type="button"
            variant={panLocked ? 'primary' : 'ghost'}
            size="icon"
            className="sm:hidden size-8 touch-target"
            onClick={() => setPanLocked((prev) => !prev)}
            aria-pressed={panLocked}
            aria-label={panLocked ? 'Unlock touch pan (scroll page)' : 'Lock touch pan on canvas'}
          >
            <Move className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 sm:size-7 touch-target"
            onClick={() => adjustZoom(-0.2)}
            aria-label="Zoom out graph"
          >
            <ZoomOut className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <span className="font-mono-tabular text-[11px] text-secondary px-1 min-w-9 text-center">
            {zoomPct}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 sm:size-7 touch-target"
            onClick={() => adjustZoom(0.2)}
            aria-label="Zoom in graph"
          >
            <ZoomIn className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 sm:size-7 touch-target"
            onClick={resetView}
            aria-label="Reset graph pan and zoom"
          >
            <Maximize2 className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>

        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={cn(
            'h-60 sm:h-72 w-full select-none',
            panLocked ? 'touch-none' : 'touch-pan-y sm:touch-none',
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          )}
        >
          <div
            ref={panLayerRef}
            style={{ transformOrigin: 'center center' }}
            className="h-full w-full will-change-transform"
          >
            <svg
              viewBox={viewBox}
              className="h-full w-full"
              role="img"
              aria-label="Graph and tree visualization canvas"
            >
              <defs>
                {(
                  [
                    'default',
                    'active',
                    'compare',
                    'swap',
                    'pivot',
                    'found',
                    'sorted',
                    'eliminated',
                  ] as const
                ).map((stateKey) => (
                  <marker
                    key={stateKey}
                    id={`${markerBaseId}-arrow-${stateKey}`}
                    viewBox="0 0 10 10"
                    refX="8.5"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={EDGE_STROKE_VAR[stateKey]} />
                  </marker>
                ))}
              </defs>

              {payload.edges.map((edge) => {
                const fromNode = nodeMap.get(edge.from);
                const toNode = nodeMap.get(edge.to);
                if (!fromNode || !toNode) {
                  return null;
                }

                const state = edge.state ?? highlights[edge.id] ?? 'default';
                const dx = toNode.x - fromNode.x;
                const dy = toNode.y - fromNode.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;

                const startOffset = NODE_RADIUS + 2;
                const endOffset = payload.directed ? NODE_RADIUS + 5 : NODE_RADIUS + 2;
                const x1 = fromNode.x + ux * startOffset;
                const y1 = fromNode.y + uy * startOffset;
                const x2 = toNode.x - ux * endOffset;
                const y2 = toNode.y - uy * endOffset;

                const midX = (fromNode.x + toNode.x) / 2;
                const midY = (fromNode.y + toNode.y) / 2;
                const labelValue =
                  edge.label ?? (edge.weight !== undefined ? String(edge.weight) : undefined);

                return (
                  <g key={edge.id} style={{ opacity: state === 'eliminated' ? 0.32 : 1 }}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={EDGE_STROKE_VAR[state]}
                      strokeWidth={state === 'default' ? 1.8 : 2.6}
                      strokeLinecap="round"
                      markerEnd={
                        payload.directed ? `url(#${markerBaseId}-arrow-${state})` : undefined
                      }
                      style={{ transition: `stroke ${transitionDuration} var(--ease-out)` }}
                    />
                    {labelValue !== undefined ? (
                      <g transform={`translate(${midX}, ${midY})`}>
                        <rect
                          x={-12}
                          y={-9}
                          width={24}
                          height={18}
                          rx={5}
                          fill="var(--bg-surface)"
                          stroke={EDGE_STROKE_VAR[state]}
                          strokeWidth={1}
                        />
                        <text
                          x={0}
                          y={3.5}
                          textAnchor="middle"
                          className="font-mono-tabular text-[10px] font-semibold"
                          fill="var(--text-primary)"
                        >
                          {labelValue}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}

              {payload.nodes.map((node) => {
                const state = node.state ?? highlights[node.id] ?? 'default';
                const isEliminated = state === 'eliminated';

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    style={{ opacity: isEliminated ? 0.35 : 1 }}
                  >
                    <circle
                      r={NODE_RADIUS}
                      fill={NODE_FILL_VAR[state]}
                      stroke={NODE_STROKE_VAR[state]}
                      strokeWidth={state === 'default' ? 1.75 : 2.5}
                      style={{
                        transition: `fill ${transitionDuration} var(--ease-out), stroke ${transitionDuration} var(--ease-out)`,
                      }}
                    />
                    <text
                      x={0}
                      y={4}
                      textAnchor="middle"
                      className="font-mono-tabular text-[12px] font-semibold"
                      fill="var(--text-primary)"
                    >
                      {node.label}
                    </text>

                    {node.badge !== undefined ? (
                      <g transform={`translate(${NODE_RADIUS - 2}, ${-NODE_RADIUS + 2})`}>
                        <rect
                          x={-14}
                          y={-8}
                          width={28}
                          height={16}
                          rx={8}
                          fill="var(--bg-elevated)"
                          stroke={NODE_STROKE_VAR[state]}
                          strokeWidth={1}
                        />
                        <text
                          x={0}
                          y={3.5}
                          textAnchor="middle"
                          className="font-mono-tabular text-[9px] font-semibold"
                          fill="var(--text-primary)"
                        >
                          {String(node.badge)}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {payload.backingArray && payload.backingArray.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            Backing Array Representation
          </div>
          <div className="flex flex-wrap gap-1.5">
            {payload.backingArray.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center rounded-sm bg-inset border border-hairline px-2.5 py-1 min-w-9"
              >
                <span className="font-mono-tabular text-xs font-semibold text-primary">
                  {String(item)}
                </span>
                <span className="font-mono-tabular text-[9px] text-muted">[{idx}]</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {payload.auxiliaryQueueOrStack ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            {payload.auxiliaryLabel ?? 'Active Frontier'}
          </div>
          {payload.auxiliaryQueueOrStack.length === 0 ? (
            <div className="font-mono-tabular text-xs text-muted">Empty</div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {payload.auxiliaryQueueOrStack.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="font-mono-tabular rounded-sm bg-viz-active/12 text-viz-active border border-viz-active/35 px-2 py-0.5 text-xs font-semibold"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {distanceEntries.length > 0 ? (
        <div className="rounded-md bg-surface border border-hairline p-3 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
            Distances / State Table
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
            {distanceEntries.map(([nodeId, dist]) => (
              <div
                key={nodeId}
                className="rounded-sm bg-inset border border-hairline px-2.5 py-1.5 flex items-center justify-between gap-2 font-mono-tabular text-xs"
              >
                <span className="text-muted font-semibold">{nodeId}</span>
                <span className="text-primary font-semibold">{String(dist)}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
