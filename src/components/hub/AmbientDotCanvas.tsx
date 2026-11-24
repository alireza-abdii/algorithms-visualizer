import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/providers/ThemeProvider';

export interface AmbientDotCanvasProps {
  className?: string;
}

const GRID_GAP = 22;
const INFLUENCE_RADIUS = 140;

export function AmbientDotCanvas({ className }: AmbientDotCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const rafRef = useRef<number | null>(null);
  const { theme } = useTheme();
  const prefersReducedMotion = useReducedMotion() ?? false;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const parent = canvas.parentElement;
    if (!parent) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;

    const drawGrid = () => {
      rafRef.current = null;
      if (width <= 0 || height <= 0) {
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const isDark = theme === 'dark';
      const baseColor = isDark ? 'rgba(255, 255, 255, 0.085)' : 'rgba(15, 18, 24, 0.11)';
      const activeRgb = isDark ? '56, 189, 248' : '2, 132, 199';
      const pointer = pointerRef.current;

      for (let x = GRID_GAP * 0.5; x < width; x += GRID_GAP) {
        for (let y = GRID_GAP * 0.5; y < height; y += GRID_GAP) {
          let radius = 1;
          let fill = baseColor;

          if (pointer.active && !prefersReducedMotion) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < INFLUENCE_RADIUS) {
              const strength = 1 - dist / INFLUENCE_RADIUS;
              const eased = strength * strength;
              radius = 1 + eased * 1.45;
              const alpha = isDark ? 0.12 + eased * 0.58 : 0.16 + eased * 0.52;
              fill = `rgba(${activeRgb}, ${alpha.toFixed(3)})`;
            }
          }

          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const scheduleDraw = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(drawGrid);
      }
    };

    const updateSize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(0, Math.floor(rect.width));
      height = Math.max(0, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawGrid();
    };

    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(parent);

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer || prefersReducedMotion) {
        return;
      }
      const rect = parent.getBoundingClientRect();
      pointerRef.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        active: true,
      };
      scheduleDraw();
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
      scheduleDraw();
    };

    if (finePointer && !prefersReducedMotion) {
      parent.addEventListener('pointermove', handlePointerMove, { passive: true });
      parent.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }

    return () => {
      resizeObserver.disconnect();
      parent.removeEventListener('pointermove', handlePointerMove);
      parent.removeEventListener('pointerleave', handlePointerLeave);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [theme, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}
