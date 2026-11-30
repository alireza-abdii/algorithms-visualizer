import { useCallback, useEffect, useState } from 'react';
import { clamp } from '@/lib/utils';
import type { SoundEvent } from '@/types/visualization';

export const SOUND_STORAGE_KEY = 'algostudio-sound-enabled';

/**
 * Major pentatonic ladder across two octaves (A3 -> A5) so element-mapped tones
 * always harmonize smoothly without harsh dissonant frequencies.
 */
const PENTATONIC_FREQUENCIES = [
  220.0, // A3
  246.94, // B3
  277.18, // C#4
  329.63, // E4
  369.99, // F#4
  440.0, // A4
  493.88, // B4
  554.37, // C#5
  659.25, // E5
  739.99, // F#5
  880.0, // A5
] as const;

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

function readInitialSoundEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function mapNormToFrequency(valueNorm: number): number {
  const clamped = clamp(Number.isFinite(valueNorm) ? valueNorm : 0.5, 0, 1);
  const index = Math.min(
    PENTATONIC_FREQUENCIES.length - 1,
    Math.round(clamped * (PENTATONIC_FREQUENCIES.length - 1))
  );
  return PENTATONIC_FREQUENCIES[index] ?? 440;
}

class HarmonicSoundSynth {
  private ctx: AudioContext | null = null;
  private enabled: boolean = readInitialSoundEnabled();
  private listeners = new Set<(enabled: boolean) => void>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtor = window.AudioContext ?? (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!AudioCtor) {
        return null;
      }
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private scheduleTone(
    ctx: AudioContext,
    frequency: number,
    waveform: OscillatorType,
    durationSec: number,
    peakGain: number,
    delaySec = 0
  ): void {
    const startTime = ctx.currentTime + delaySec;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + durationSec + 0.01);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, next ? 'true' : 'false');
    } catch {
      // Ignore storage persistence errors
    }
    if (next) {
      this.ensureContext();
    }
    this.listeners.forEach((listener) => {
      listener(next);
    });
  }

  public toggle(): boolean {
    const next = !this.enabled;
    this.setEnabled(next);
    return next;
  }

  public subscribe(listener: (enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public playEvent(event: SoundEvent, force = false): void {
    if (!this.enabled && !force) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    const baseFreq = mapNormToFrequency(event.valueNorm);

    switch (event.type) {
      case 'compare':
        this.scheduleTone(ctx, baseFreq, 'sine', 0.065, 0.035);
        break;
      case 'swap':
        this.scheduleTone(ctx, baseFreq * 1.12, 'triangle', 0.085, 0.045);
        break;
      case 'found':
        this.scheduleTone(ctx, baseFreq, 'sine', 0.13, 0.045, 0);
        this.scheduleTone(ctx, baseFreq * 1.5, 'sine', 0.15, 0.038, 0.05);
        break;
      case 'complete':
        this.scheduleTone(ctx, 440.0, 'sine', 0.14, 0.036, 0);
        this.scheduleTone(ctx, 554.37, 'sine', 0.14, 0.038, 0.06);
        this.scheduleTone(ctx, 659.25, 'sine', 0.16, 0.04, 0.12);
        this.scheduleTone(ctx, 880.0, 'sine', 0.22, 0.042, 0.18);
        break;
    }
  }
}

export const soundSynth = new HarmonicSoundSynth();

export function useSoundSynth() {
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => soundSynth.isEnabled());

  useEffect(() => {
    return soundSynth.subscribe((next) => {
      setSoundEnabledState(next);
    });
  }, []);

  const setSoundEnabled = useCallback((next: boolean) => {
    soundSynth.setEnabled(next);
  }, []);

  const toggleSound = useCallback(() => {
    soundSynth.toggle();
  }, []);

  const playStepSound = useCallback((event?: SoundEvent) => {
    if (event) {
      soundSynth.playEvent(event);
    }
  }, []);

  return {
    soundEnabled,
    setSoundEnabled,
    toggleSound,
    playStepSound,
  };
}
