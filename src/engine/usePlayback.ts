import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getStepIntervalMs } from '@/lib/motion';
import { clamp } from '@/lib/utils';
import type { AlgorithmDefinition, StagePayload, VisualizationStep } from '@/types/visualization';

export const PLAYBACK_SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2, 4] as const;

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'completed';

export interface UsePlaybackOptions<
  TInput = unknown,
  TPayload extends StagePayload = StagePayload,
> {
  algorithm: AlgorithmDefinition<TInput, TPayload>;
  initialSpeed?: number;
  enableKeyboardShortcuts?: boolean;
  onStepChange?: (step: VisualizationStep<TPayload>, stepIndex: number) => void;
}

export interface PlaybackController<
  TInput = unknown,
  TPayload extends StagePayload = StagePayload,
> {
  steps: readonly VisualizationStep<TPayload>[];
  currentIndex: number;
  totalSteps: number;
  currentStep: VisualizationStep<TPayload>;
  status: PlaybackStatus;
  isPlaying: boolean;
  isCompleted: boolean;
  canStepBackward: boolean;
  canStepForward: boolean;
  progress: number;
  speed: number;
  input: TInput;
  activePresetId: string | 'custom' | 'random';
  customInputError: string | null;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  jumpToStart: () => void;
  jumpToEnd: () => void;
  seekTo: (index: number) => void;
  setSpeed: (multiplier: number) => void;
  reset: () => void;
  selectPreset: (presetId: string) => void;
  randomizeInput: () => void;
  applyCustomInput: (raw: string) => boolean;
  applyLiveInput: (
    nextInput: TInput,
    options?: { jumpToEnd?: boolean; targetIndex?: number }
  ) => void;
}

const FALLBACK_STEP: VisualizationStep<StagePayload> = {
  id: 0,
  payload: { kind: 'array-bars', values: [] },
  highlights: {},
  activeLines: [],
  explanation: 'No visualization steps generated.',
  metrics: {
    comparisons: 0,
    swaps: 0,
    arrayAccesses: 0,
    steps: 0,
    recursionDepth: 0,
  },
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function usePlayback<TInput = unknown, TPayload extends StagePayload = StagePayload>({
  algorithm,
  initialSpeed = 1,
  enableKeyboardShortcuts = true,
  onStepChange,
}: UsePlaybackOptions<TInput, TPayload>): PlaybackController<TInput, TPayload> {
  const [input, setInput] = useState<TInput>(() => algorithm.defaultInput);
  const [activePresetId, setActivePresetId] = useState<string | 'custom' | 'random'>(
    () => algorithm.presets[0]?.id ?? 'default'
  );
  const [customInputError, setCustomInputError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [speed, setSpeedState] = useState<number>(() => clamp(initialSpeed, 0.25, 4));

  const previousSlugRef = useRef<string>(algorithm.slug);
  const onStepChangeRef = useRef(onStepChange);
  onStepChangeRef.current = onStepChange;

  useEffect(() => {
    if (previousSlugRef.current !== algorithm.slug) {
      previousSlugRef.current = algorithm.slug;
      setInput(algorithm.defaultInput);
      setActivePresetId(algorithm.presets[0]?.id ?? 'default');
      setCustomInputError(null);
      setCurrentIndex(0);
      setStatus('idle');
    }
  }, [algorithm]);

  const steps = useMemo<readonly VisualizationStep<TPayload>[]>(() => {
    const generated = algorithm.generateSteps(input);
    if (generated.length > 0) {
      return generated;
    }
    return [FALLBACK_STEP as VisualizationStep<TPayload>];
  }, [algorithm, input]);

  const totalSteps = steps.length;
  const safeIndex = clamp(currentIndex, 0, Math.max(0, totalSteps - 1));
  const currentStep = steps[safeIndex] ?? (FALLBACK_STEP as VisualizationStep<TPayload>);

  useEffect(() => {
    if (safeIndex !== currentIndex) {
      setCurrentIndex(safeIndex);
    }
  }, [safeIndex, currentIndex]);

  useEffect(() => {
    onStepChangeRef.current?.(currentStep, safeIndex);
  }, [currentStep, safeIndex]);

  useEffect(() => {
    if (status !== 'playing') {
      return;
    }

    if (safeIndex >= totalSteps - 1) {
      setStatus('completed');
      return;
    }

    const timerId = window.setTimeout(() => {
      setCurrentIndex((prev) => {
        const next = Math.min(prev + 1, totalSteps - 1);
        if (next >= totalSteps - 1) {
          setStatus('completed');
        }
        return next;
      });
    }, getStepIntervalMs(speed));

    return () => {
      window.clearTimeout(timerId);
    };
  }, [status, safeIndex, totalSteps, speed]);

  const play = useCallback(() => {
    if (totalSteps <= 1) {
      setStatus('completed');
      return;
    }
    setCurrentIndex((prev) => (prev >= totalSteps - 1 ? 0 : prev));
    setStatus('playing');
  }, [totalSteps]);

  const pause = useCallback(() => {
    setStatus((prev) => (prev === 'playing' ? 'paused' : prev));
  }, []);

  const togglePlay = useCallback(() => {
    if (status === 'playing') {
      pause();
    } else {
      play();
    }
  }, [status, pause, play]);

  const stepForward = useCallback(() => {
    setCurrentIndex((prev) => {
      const next = Math.min(prev + 1, totalSteps - 1);
      setStatus(next >= totalSteps - 1 ? 'completed' : 'paused');
      return next;
    });
  }, [totalSteps]);

  const stepBackward = useCallback(() => {
    setCurrentIndex((prev) => {
      const next = Math.max(prev - 1, 0);
      setStatus(next === 0 ? 'idle' : 'paused');
      return next;
    });
  }, []);

  const jumpToStart = useCallback(() => {
    setCurrentIndex(0);
    setStatus('idle');
  }, []);

  const jumpToEnd = useCallback(() => {
    const last = Math.max(0, totalSteps - 1);
    setCurrentIndex(last);
    setStatus('completed');
  }, [totalSteps]);

  const seekTo = useCallback(
    (index: number) => {
      const clamped = clamp(Math.round(index), 0, Math.max(0, totalSteps - 1));
      setCurrentIndex(clamped);
      setStatus((prev) => {
        if (prev === 'playing') {
          return clamped >= totalSteps - 1 ? 'completed' : 'playing';
        }
        if (clamped >= totalSteps - 1) {
          return 'completed';
        }
        return clamped === 0 ? 'idle' : 'paused';
      });
    },
    [totalSteps]
  );

  const setSpeed = useCallback((multiplier: number) => {
    setSpeedState(clamp(multiplier, 0.25, 4));
  }, []);

  const reset = useCallback(() => {
    setCurrentIndex(0);
    setStatus('idle');
  }, []);

  const selectPreset = useCallback(
    (presetId: string) => {
      const match = algorithm.presets.find((preset) => preset.id === presetId);
      if (!match) {
        return;
      }
      setInput(match.data);
      setActivePresetId(match.id);
      setCustomInputError(null);
      setCurrentIndex(0);
      setStatus('idle');
    },
    [algorithm.presets]
  );

  const randomizeInput = useCallback(() => {
    if (!algorithm.createRandomInput) {
      return;
    }
    const nextInput = algorithm.createRandomInput();
    setInput(nextInput);
    setActivePresetId('random');
    setCustomInputError(null);
    setCurrentIndex(0);
    setStatus('idle');
  }, [algorithm]);

  const applyCustomInput = useCallback(
    (raw: string): boolean => {
      if (!algorithm.parseCustomInput) {
        setCustomInputError('Custom input is not configured for this visualizer yet.');
        return false;
      }
      const parsed = algorithm.parseCustomInput(raw);
      if (parsed === null) {
        setCustomInputError('Invalid input format. Check syntax or bounds and try again.');
        return false;
      }
      setInput(parsed);
      setActivePresetId('custom');
      setCustomInputError(null);
      setCurrentIndex(0);
      setStatus('idle');
      return true;
    },
    [algorithm]
  );

  const applyLiveInput = useCallback(
    (nextInput: TInput, options?: { jumpToEnd?: boolean; targetIndex?: number }) => {
      const generated = algorithm.generateSteps(nextInput);
      const maxIdx = Math.max(0, generated.length - 1);
      const nextIdx =
        options?.targetIndex !== undefined
          ? clamp(options.targetIndex, 0, maxIdx)
          : options?.jumpToEnd
            ? maxIdx
            : 0;
      setInput(nextInput);
      setActivePresetId('custom');
      setCustomInputError(null);
      setCurrentIndex(nextIdx);
      setStatus(nextIdx >= maxIdx ? 'completed' : nextIdx === 0 ? 'idle' : 'paused');
    },
    [algorithm]
  );

  useEffect(() => {
    if (!enableKeyboardShortcuts) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableElement(event.target)) {
        return;
      }

      switch (event.key) {
        case ' ':
          event.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          event.preventDefault();
          stepForward();
          break;
        case 'ArrowLeft':
          event.preventDefault();
          stepBackward();
          break;
        case 'Home':
          event.preventDefault();
          jumpToStart();
          break;
        case 'End':
          event.preventDefault();
          jumpToEnd();
          break;
        case 'r':
        case 'R':
          event.preventDefault();
          reset();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    enableKeyboardShortcuts,
    togglePlay,
    stepForward,
    stepBackward,
    jumpToStart,
    jumpToEnd,
    reset,
  ]);

  const progress = totalSteps <= 1 ? 100 : Math.round((safeIndex / (totalSteps - 1)) * 100);

  return {
    steps,
    currentIndex: safeIndex,
    totalSteps,
    currentStep,
    status,
    isPlaying: status === 'playing',
    isCompleted: status === 'completed',
    canStepBackward: safeIndex > 0,
    canStepForward: safeIndex < totalSteps - 1,
    progress,
    speed,
    input,
    activePresetId,
    customInputError,
    play,
    pause,
    togglePlay,
    stepForward,
    stepBackward,
    jumpToStart,
    jumpToEnd,
    seekTo,
    setSpeed,
    reset,
    selectPreset,
    randomizeInput,
    applyCustomInput,
    applyLiveInput,
  };
}
