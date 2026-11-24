import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Database,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  searchAlgorithms,
} from '@/algorithms/registry';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { soundSynth, useSoundSynth } from '@/engine/soundSynth';
import { PLAYBACK_SPEED_OPTIONS, usePlayback } from '@/engine/usePlayback';
import { useTheme } from '@/providers/ThemeProvider';
import type { AlgorithmCategoryId, SoundEvent } from '@/types/visualization';

type FilterTab = AlgorithmCategoryId | 'all';

export function App() {
  const { theme, themeLabel } = useTheme();
  const [categoryFilter, setCategoryFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>('bubble-sort');
  const [customDraft, setCustomDraft] = useState('12, 24, 34, 23, 55, 7');

  const filteredAlgorithms = useMemo(
    () => searchAlgorithms(query, categoryFilter),
    [query, categoryFilter]
  );

  const selectedAlgorithm = useMemo(
    () =>
      filteredAlgorithms.find((item) => item.slug === selectedSlug) ??
      filteredAlgorithms[0] ??
      ALGORITHM_REGISTRY[0]!,
    [filteredAlgorithms, selectedSlug]
  );

  const { soundEnabled, toggleSound, playStepSound } = useSoundSynth();

  const playback = usePlayback({
    algorithm: selectedAlgorithm,
    onStepChange: (step) => {
      if (step.soundEvent) {
        playStepSound(step.soundEvent);
      }
    },
  });

  const handlePreviewTone = (type: SoundEvent['type'], valueNorm: number) => {
    if (!soundEnabled) {
      soundSynth.setEnabled(true);
    }
    soundSynth.playEvent({ type, valueNorm }, true);
  };

  const repoCount = ALGORITHM_REGISTRY.filter((item) => item.source === 'repo').length;
  const addedCount = ALGORITHM_REGISTRY.length - repoCount;

  const handleApplyCustom = () => {
    const ok = playback.applyCustomInput(customDraft);
    if (ok) {
      toast.success('Custom input applied', {
        description: `Generated ${playback.totalSteps} timeline frames for ${selectedAlgorithm.name}.`,
      });
    } else {
      toast.error('Invalid custom input', {
        description: 'Enter at least 2 comma-separated numbers (e.g., 14, 7, 29, 3).',
      });
    }
  };

  return (
    <main className="min-h-screen bg-canvas studio-dot-grid text-primary px-5 py-8 transition-colors duration-200 ease-out">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="studio-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
              <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular text-[11px] font-medium tracking-wider uppercase text-accent">
                Step 05 · Universal Playback Controller (usePlayback)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-primary">
              AlgoStudio Playback Engine
            </h1>
            <p className="text-sm text-secondary leading-relaxed">
              <span className="font-semibold text-primary">{themeLabel}</span>{' '}
              <span className="font-mono-tabular text-xs text-muted">({theme})</span> ·{' '}
              <span className="font-mono-tabular text-viz-found">{repoCount} repo</span> +{' '}
              <span className="font-mono-tabular text-viz-active">{addedCount} added</span> algorithms ·
              Keyboard shortcuts enabled globally outside inputs.
            </p>
          </div>
          <ThemeToggle />
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 studio-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={[
                    'rounded-pill px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer',
                    categoryFilter === 'all'
                      ? 'bg-accent text-white dark:text-[#090A0D] border-transparent'
                      : 'bg-inset text-secondary border-hairline hover:text-primary',
                  ].join(' ')}
                >
                  All ({ALGORITHM_REGISTRY.length})
                </button>
                {ALGORITHM_CATEGORIES.map((cat) => {
                  const count = ALGORITHM_REGISTRY.filter((a) => a.category === cat.id).length;
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={[
                        'rounded-pill px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer',
                        active
                          ? 'bg-accent text-white dark:text-[#090A0D] border-transparent'
                          : 'bg-inset text-secondary border-hairline hover:text-primary',
                      ].join(' ')}
                    >
                      {cat.shortTitle} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full">
                <Search
                  className="size-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter name, ID, path..."
                  aria-label="Filter algorithms"
                  className="pl-8 h-8 text-xs"
                />
              </div>
            </div>

            <div className="max-h-[540px] overflow-y-auto divide-y divide-hairline rounded-md border border-hairline bg-inset">
              {filteredAlgorithms.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted">
                  No algorithms match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filteredAlgorithms.map((algo) => {
                  const isSelected = selectedAlgorithm.slug === algo.slug;
                  return (
                    <button
                      key={algo.id}
                      type="button"
                      onClick={() => setSelectedSlug(algo.slug)}
                      className={[
                        'w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer',
                        isSelected ? 'bg-surface' : 'hover:bg-elevated/70',
                      ].join(' ')}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-[11px] font-semibold text-accent">
                            {algo.id}
                          </span>
                          <span className="text-sm font-medium text-primary truncate">
                            {algo.name}
                          </span>
                        </div>
                        <div className="font-mono-tabular text-[11px] text-muted truncate mt-0.5">
                          {algo.repoPath ?? algo.subcategory}
                        </div>
                      </div>
                      <Badge variant="mono" className="shrink-0">
                        {algo.complexity.timeAverage}
                      </Badge>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <aside className="lg:col-span-7 studio-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{selectedAlgorithm.id}</Badge>
                  <Badge variant="mono">{selectedAlgorithm.stageType}</Badge>
                  <Badge
                    variant={
                      playback.status === 'playing'
                        ? 'active'
                        : playback.status === 'completed'
                          ? 'found'
                          : 'default'
                    }
                  >
                    {playback.status}
                  </Badge>
                </div>
                <h2 className="text-lg font-semibold text-primary mt-2">
                  {selectedAlgorithm.name}
                </h2>
              </div>

              <div className="font-mono-tabular text-xs text-secondary bg-inset border border-hairline rounded-md px-3 py-1.5">
                Step {playback.currentIndex + 1} / {playback.totalSteps} ({playback.progress}%)
              </div>
            </div>

            <div className="rounded-md bg-elevated border border-hairline p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Jump to start"
                    onClick={playback.jumpToStart}
                    disabled={!playback.canStepBackward && playback.currentIndex === 0}
                  >
                    <SkipBack className="size-4" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Step backward"
                    onClick={playback.stepBackward}
                    disabled={!playback.canStepBackward}
                  >
                    <ChevronLeft className="size-4" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={playback.togglePlay}
                    aria-label={playback.isPlaying ? 'Pause playback' : 'Play timeline'}
                  >
                    {playback.isPlaying ? (
                      <>
                        <Pause className="size-4" strokeWidth={1.75} />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="size-4" strokeWidth={1.75} />
                        {playback.isCompleted ? 'Replay' : 'Play'}
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Step forward"
                    onClick={playback.stepForward}
                    disabled={!playback.canStepForward}
                  >
                    <ChevronRight className="size-4" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Jump to end"
                    onClick={playback.jumpToEnd}
                    disabled={!playback.canStepForward}
                  >
                    <SkipForward className="size-4" strokeWidth={1.75} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={playback.reset} aria-label="Reset timeline">
                    <RotateCcw className="size-3.5" strokeWidth={1.75} />
                    Reset
                  </Button>
                  <Button
                    variant={soundEnabled ? 'elevated' : 'ghost'}
                    size="sm"
                    onClick={toggleSound}
                    aria-pressed={soundEnabled}
                    aria-label={soundEnabled ? 'Mute step audio' : 'Enable step audio'}
                  >
                    {soundEnabled ? (
                      <>
                        <Volume2 className="size-3.5 text-viz-found" strokeWidth={1.75} />
                        Sound On
                      </>
                    ) : (
                      <>
                        <VolumeX className="size-3.5 text-muted" strokeWidth={1.75} />
                        Muted
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {PLAYBACK_SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => playback.setSpeed(opt)}
                      className={[
                        'font-mono-tabular rounded-pill px-2 py-0.5 text-[11px] border transition-colors cursor-pointer',
                        playback.speed === opt
                          ? 'bg-accent text-white dark:text-[#090A0D] border-transparent font-semibold'
                          : 'bg-inset text-muted border-hairline hover:text-primary',
                      ].join(' ')}
                    >
                      {opt}x
                    </button>
                  ))}
                </div>
              </div>

              <Slider
                aria-label="Timeline scrubber"
                min={0}
                max={Math.max(0, playback.totalSteps - 1)}
                step={1}
                value={[playback.currentIndex]}
                onValueChange={(vals) => {
                  const idx = vals[0];
                  if (typeof idx === 'number') {
                    playback.seekTo(idx);
                  }
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                <div className="sm:col-span-4">
                  <Select
                    value={playback.activePresetId}
                    onValueChange={(val) => {
                      if (val !== 'custom' && val !== 'random') {
                        playback.selectPreset(val);
                      }
                    }}
                  >
                    <SelectTrigger aria-label="Input preset">
                      <SelectValue placeholder="Choose preset" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedAlgorithm.presets.map((preset) => (
                        <SelectItem key={preset.id} value={preset.id}>
                          {preset.label}
                        </SelectItem>
                      ))}
                      {playback.activePresetId === 'custom' ? (
                        <SelectItem value="custom">Custom Input</SelectItem>
                      ) : null}
                      {playback.activePresetId === 'random' ? (
                        <SelectItem value="random">Randomized Input</SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-5 flex gap-1.5">
                  <Input
                    mono
                    aria-label="Custom comma-separated numbers"
                    value={customDraft}
                    onChange={(e) => setCustomDraft(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button variant="elevated" size="sm" onClick={handleApplyCustom}>
                    Apply
                  </Button>
                </div>
                <div className="sm:col-span-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-9"
                    onClick={playback.randomizeInput}
                  >
                    <Shuffle className="size-3.5" strokeWidth={1.75} />
                    Randomize
                  </Button>
                </div>
              </div>
              {playback.customInputError ? (
                <p className="text-xs text-viz-swap">{playback.customInputError}</p>
              ) : null}
            </div>

            <div className="rounded-md bg-surface border border-hairline p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Current Step Narration
                </span>
                <span className="font-mono-tabular text-xs text-accent">
                  activeLines: [{playback.currentStep.activeLines.join(', ')}]
                </span>
              </div>
              <p className="text-sm text-primary leading-relaxed">
                {playback.currentStep.explanation}
              </p>
              <div className="grid grid-cols-4 gap-2 pt-1">
                <div className="rounded-sm bg-inset px-2.5 py-1.5 border border-hairline">
                  <div className="text-[10px] text-muted uppercase">Comparisons</div>
                  <div className="font-mono-tabular text-sm font-semibold text-primary">
                    {playback.currentStep.metrics.comparisons}
                  </div>
                </div>
                <div className="rounded-sm bg-inset px-2.5 py-1.5 border border-hairline">
                  <div className="text-[10px] text-muted uppercase">Swaps</div>
                  <div className="font-mono-tabular text-sm font-semibold text-primary">
                    {playback.currentStep.metrics.swaps}
                  </div>
                </div>
                <div className="rounded-sm bg-inset px-2.5 py-1.5 border border-hairline">
                  <div className="text-[10px] text-muted uppercase">Accesses</div>
                  <div className="font-mono-tabular text-sm font-semibold text-primary">
                    {playback.currentStep.metrics.arrayAccesses}
                  </div>
                </div>
                <div className="rounded-sm bg-inset px-2.5 py-1.5 border border-hairline">
                  <div className="text-[10px] text-muted uppercase">Depth</div>
                  <div className="font-mono-tabular text-sm font-semibold text-primary">
                    {playback.currentStep.metrics.recursionDepth}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted uppercase tracking-wider">
                  <Code2 className="size-3.5" strokeWidth={1.75} />
                  <span>Line-Synced Source</span>
                </div>
                <div className="rounded-md bg-inset border border-hairline p-2.5 font-mono-tabular text-[11px] space-y-0.5 overflow-x-auto">
                  {selectedAlgorithm.code.split('\n').map((line, index) => {
                    const lineNumber = index + 1;
                    const isActiveLine = playback.currentStep.activeLines.includes(lineNumber);
                    return (
                      <div
                        key={lineNumber}
                        className={[
                          'flex gap-2 px-1.5 py-0.5 rounded-xs',
                          isActiveLine ? 'bg-accent/15 text-primary font-semibold' : 'text-secondary',
                        ].join(' ')}
                      >
                        <span className="text-muted select-none w-4 text-right">{lineNumber}</span>
                        <span className="whitespace-pre">{line}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted uppercase tracking-wider">
                  <Database className="size-3.5" strokeWidth={1.75} />
                  <span>Current Frame Snapshot</span>
                </div>
                <pre className="max-h-44 overflow-auto rounded-md bg-inset border border-hairline p-2.5 font-mono-tabular text-[11px] text-primary">
                  {JSON.stringify(
                    {
                      stepId: playback.currentStep.id,
                      highlights: playback.currentStep.highlights,
                      pointers: playback.currentStep.pointers,
                      payload: playback.currentStep.payload,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-hairline text-[11px] text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <Keyboard className="size-3.5 text-accent" strokeWidth={1.75} />
                <span>Shortcuts:</span>
                <Badge variant="mono">Space · Play/Pause</Badge>
                <Badge variant="mono">← / → · Step</Badge>
                <Badge variant="mono">Home / End · Jump</Badge>
                <Badge variant="mono">R · Reset</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-muted">Test Audio:</span>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => handlePreviewTone('compare', 0.35)}>
                  Compare
                </Button>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => handlePreviewTone('swap', 0.7)}>
                  Swap
                </Button>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => handlePreviewTone('found', 0.85)}>
                  Found
                </Button>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={() => handlePreviewTone('complete', 1)}>
                  Complete
                </Button>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
