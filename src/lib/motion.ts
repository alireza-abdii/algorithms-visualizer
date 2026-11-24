import type { Transition } from 'motion/react';
import { clamp } from '@/lib/utils';

/** Crisp UI micro-interaction spring (<220ms settle), decoupled from algorithm playback speed. */
export const UI_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

/** Tactile floating dock / modal spring transition. */
export const DOCK_SPRING: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 28,
  mass: 0.9,
};

/** Emil Kowalski custom cubic-bezier curves. */
export const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT_STRONG = [0.77, 0, 0.175, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

/** Responsive ease-out curve for opacity/color/scale micro-transitions. */
export const EASE_OUT_CRISP: Transition = {
  duration: 0.18,
  ease: EASE_OUT_STRONG,
};

/** Minimal cross-fade when the user prefers reduced motion. */
export const REDUCED_TRANSITION: Transition = {
  duration: 0.08,
  ease: 'linear',
};

/**
 * Compute GPU-composited step transition scaled inversely to playback speed (0.25x–4x).
 * Collapses cleanly to REDUCED_TRANSITION when prefers-reduced-motion is active.
 */
export function getPlaybackStepTransition(
  speedMultiplier: number,
  reducedMotion: boolean
): Transition {
  if (reducedMotion) {
    return REDUCED_TRANSITION;
  }

  const speed = clamp(speedMultiplier, 0.25, 4);
  if (speed >= 2.5) {
    return {
      duration: clamp(0.14 / (speed / 2), 0.05, 0.14),
      ease: EASE_OUT_STRONG,
    };
  }

  return {
    type: 'spring',
    stiffness: Math.round(280 * Math.sqrt(speed)),
    damping: Math.round(26 + speed * 3),
    mass: 0.85,
  };
}

/** Deterministic millisecond interval between timeline steps for a given speed multiplier. */
export function getStepIntervalMs(speedMultiplier: number, baseMs = 520): number {
  const speed = clamp(speedMultiplier, 0.25, 4);
  return Math.max(45, Math.round(baseMs / speed));
}
