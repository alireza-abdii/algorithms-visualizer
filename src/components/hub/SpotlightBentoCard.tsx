import { useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useTheme } from '@/providers/ThemeProvider';

export interface SpotlightBentoCardProps {
  to?: string;
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
}

export function SpotlightBentoCard({
  to,
  children,
  className,
  spotlightColor,
}: SpotlightBentoCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const prefersReducedMotion = useReducedMotion() ?? false;

  const resolvedSpotlight =
    spotlightColor ?? (theme === 'dark' ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.08)');

  useEffect(() => {
    const container = containerRef.current;
    const overlay = overlayRef.current;
    if (!container || !overlay || prefersReducedMotion) {
      return;
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = Math.round(event.clientX - rect.left);
      const y = Math.round(event.clientY - rect.top);
      overlay.style.background = `radial-gradient(280px circle at ${x}px ${y}px, ${resolvedSpotlight}, transparent 72%)`;
      overlay.style.opacity = '1';
    };

    const handlePointerLeave = () => {
      overlay.style.opacity = '0';
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [resolvedSpotlight, prefersReducedMotion]);

  const cardSurfaceClasses = cn(
    'group relative overflow-hidden studio-card p-4 sm:p-5 transition-[border-color,background-color] duration-200 ease-[var(--ease-out)]',
    'hover:border-strong',
    to &&
      'block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    className
  );

  const innerContent = (
    <>
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 ease-[var(--ease-out)]"
      />
      <div className="relative z-10 h-full">{children}</div>
    </>
  );

  if (to) {
    return (
      <div ref={containerRef} className="h-full">
        <Link to={to} className={cn(cardSurfaceClasses, 'h-full')}>
          {innerContent}
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cardSurfaceClasses}>
      {innerContent}
    </div>
  );
}
