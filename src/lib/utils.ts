import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge Tailwind CSS class names safely, resolving utility conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Clamp a numeric value inclusively between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Format numeric telemetry counters for tabular display. */
export function formatMetric(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
