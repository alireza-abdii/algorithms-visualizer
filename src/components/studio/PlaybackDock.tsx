import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PLAYBACK_SPEED_OPTIONS, type PlaybackController } from '@/engine/usePlayback';
import { cn, formatMetric } from '@/lib/utils';
import type { StagePayload } from '@/types/visualization';

export interface PlaybackDockProps {
  playback: PlaybackController<unknown, StagePayload>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  className?: string;
}

export function PlaybackDock({
  playback,
  soundEnabled,
  onToggleSound,
  className,
}: PlaybackDockProps) {
  const cycleSpeed = () => {
    const idx = PLAYBACK_SPEED_OPTIONS.findIndex((opt) => opt === playback.speed);
    const next = PLAYBACK_SPEED_OPTIONS[(idx + 1) % PLAYBACK_SPEED_OPTIONS.length] ?? 1;
    playback.setSpeed(next);
  };

  return (
    <section
      aria-label="Floating playback dock"
      className={cn(
        'fixed bottom-[max(0.625rem,env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-[760px]',
        className
      )}
    >
      <div className="studio-dock rounded-xl sm:rounded-pill px-3 sm:px-4 py-2 sm:py-2.5 flex flex-col gap-1.5 sm:gap-2">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="font-mono-tabular text-[11px] font-medium text-secondary shrink-0">
            <span className="hidden sm:inline">Step </span>
            {formatMetric(playback.currentIndex + 1)}/{formatMetric(playback.totalSteps)}
          </span>

          <Slider
            aria-label="Timeline scrubber"
            min={0}
            max={Math.max(0, playback.totalSteps - 1)}
            step={1}
            value={[playback.currentIndex]}
            onValueChange={(values) => {
              const nextIndex = values[0];
              if (typeof nextIndex === 'number') {
                playback.seekTo(nextIndex);
              }
            }}
            className="flex-1"
          />

          <span className="hidden sm:inline-block font-mono-tabular text-[11px] text-muted w-9 text-right shrink-0">
            {playback.progress}%
          </span>

          {/* Mobile inline speed cycle + sound mute */}
          <div className="flex sm:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label={`Playback speed ${playback.speed}x (tap to cycle)`}
              className="font-mono-tabular rounded-pill bg-inset border border-strong px-2.5 py-1 text-[11px] font-semibold text-primary min-h-8 cursor-pointer"
            >
              {playback.speed}x
            </button>
            <Button
              type="button"
              variant={soundEnabled ? 'elevated' : 'ghost'}
              size="icon"
              className="size-8 rounded-pill touch-target"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute harmonic step audio' : 'Enable harmonic step audio'}
            >
              {soundEnabled ? (
                <Volume2
                  className="size-3.5 text-viz-found"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <VolumeX className="size-3.5 text-muted" strokeWidth={1.75} aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 sm:flex-initial items-center justify-between sm:justify-start gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 rounded-pill touch-target"
                  aria-label="Jump to start"
                  onClick={playback.jumpToStart}
                  disabled={!playback.canStepBackward && playback.currentIndex === 0}
                >
                  <SkipBack className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent shortcut="Home">Jump to start</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 rounded-pill touch-target"
                  aria-label="Step backward"
                  onClick={playback.stepBackward}
                  disabled={!playback.canStepBackward}
                >
                  <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent shortcut="←">Step backward</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="primary"
                  size="pill"
                  className="h-9 sm:h-8 px-4 sm:px-3.5"
                  onClick={playback.togglePlay}
                  aria-label={playback.isPlaying ? 'Pause playback' : 'Play timeline'}
                >
                  {playback.isPlaying ? (
                    <>
                      <Pause className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>{playback.isCompleted ? 'Replay' : 'Play'}</span>
                    </>
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent shortcut="Space">
                {playback.isPlaying ? 'Pause' : 'Play / Replay'}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 rounded-pill touch-target"
                  aria-label="Step forward"
                  onClick={playback.stepForward}
                  disabled={!playback.canStepForward}
                >
                  <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent shortcut="→">Step forward</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 rounded-pill touch-target"
                  aria-label="Jump to end"
                  onClick={playback.jumpToEnd}
                  disabled={!playback.canStepForward}
                >
                  <SkipForward className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent shortcut="End">Jump to end</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 sm:size-8 rounded-pill touch-target"
                  aria-label="Reset timeline"
                  onClick={playback.reset}
                >
                  <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent shortcut="R">Reset</TooltipContent>
            </Tooltip>
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <fieldset
              aria-label="Playback speed multiplier"
              className="inline-flex items-center gap-0.5 rounded-pill bg-inset p-0.5 border border-hairline m-0 min-w-0"
            >
              {PLAYBACK_SPEED_OPTIONS.map((option) => {
                const isSelected = playback.speed === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => playback.setSpeed(option)}
                    aria-pressed={isSelected}
                    className={cn(
                      'font-mono-tabular rounded-pill px-2 py-0.5 text-[11px] transition-[background-color,color] duration-150 ease-[var(--ease-out)] cursor-pointer',
                      'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
                      isSelected
                        ? 'bg-surface text-primary font-semibold shadow-xs border border-strong'
                        : 'text-muted hover:text-primary border border-transparent'
                    )}
                  >
                    {option}x
                  </button>
                );
              })}
            </fieldset>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant={soundEnabled ? 'elevated' : 'ghost'}
                  size="icon"
                  className="size-8 rounded-pill"
                  onClick={onToggleSound}
                  aria-pressed={soundEnabled}
                  aria-label={
                    soundEnabled ? 'Mute harmonic step audio' : 'Enable harmonic step audio'
                  }
                >
                  {soundEnabled ? (
                    <Volume2
                      className="size-3.5 text-viz-found"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <VolumeX
                      className="size-3.5 text-muted"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {soundEnabled ? 'Sound On (click to mute)' : 'Muted (click to enable)'}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </section>
  );
}
