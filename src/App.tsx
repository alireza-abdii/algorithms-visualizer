import { useMemo, useState } from 'react';
import { Database, Keyboard, Search, Sparkles } from 'lucide-react';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  searchAlgorithms,
} from '@/algorithms/registry';
import { CodeInspector } from '@/components/studio/CodeInspector';
import { InputWorkbench } from '@/components/studio/InputWorkbench';
import { PlaybackDock } from '@/components/studio/PlaybackDock';
import { TelemetryTicker } from '@/components/studio/TelemetryTicker';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useSoundSynth } from '@/engine/soundSynth';
import { usePlayback } from '@/engine/usePlayback';
import { useTheme } from '@/providers/ThemeProvider';
import type { AlgorithmCategoryId } from '@/types/visualization';

type FilterTab = AlgorithmCategoryId | 'all';

export function App() {
  const { theme, themeLabel } = useTheme();
  const [categoryFilter, setCategoryFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>('bubble-sort');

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

  const previousStep =
    playback.currentIndex > 0 ? playback.steps[playback.currentIndex - 1] : undefined;

  const repoCount = ALGORITHM_REGISTRY.filter((item) => item.source === 'repo').length;
  const addedCount = ALGORITHM_REGISTRY.length - repoCount;

  return (
    <main className="min-h-screen bg-canvas studio-dot-grid text-primary px-5 pt-8 pb-36 transition-colors duration-200 ease-out">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="studio-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
              <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular text-[11px] font-medium tracking-wider uppercase text-accent">
                Step 08 · Floating Playback Dock, Input Workbench &amp; Telemetry Ticker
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
              Docked timeline controls &amp; live delta telemetry.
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
                  <Badge variant="mono">{selectedAlgorithm.complexity.timeAverage}</Badge>
                </div>
                <h2 className="text-lg font-semibold text-primary mt-2">
                  {selectedAlgorithm.name}
                </h2>
              </div>

              <div className="font-mono-tabular text-xs text-secondary bg-inset border border-hairline rounded-md px-3 py-1.5">
                Space: {selectedAlgorithm.complexity.space}
              </div>
            </div>

            <InputWorkbench
              algorithmName={selectedAlgorithm.name}
              presets={selectedAlgorithm.presets}
              activePresetId={playback.activePresetId}
              onSelectPreset={playback.selectPreset}
              onRandomize={playback.randomizeInput}
              onApplyCustomInput={playback.applyCustomInput}
              customInputError={playback.customInputError}
              hasRandomGenerator={Boolean(selectedAlgorithm.createRandomInput)}
              hasCustomParser={Boolean(selectedAlgorithm.parseCustomInput)}
            />

            <TelemetryTicker
              metrics={playback.currentStep.metrics}
              previousMetrics={previousStep?.metrics}
              stepIndex={playback.currentIndex}
              totalSteps={playback.totalSteps}
              status={playback.status}
            />

            <CodeInspector
              code={selectedAlgorithm.code}
              activeLines={playback.currentStep.activeLines}
              explanation={playback.currentStep.explanation}
              stepIndex={playback.currentIndex}
              totalSteps={playback.totalSteps}
              pointers={playback.currentStep.pointers}
              repoPath={selectedAlgorithm.repoPath}
              algorithmName={selectedAlgorithm.name}
            />

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted uppercase tracking-wider">
                <Database className="size-3.5" strokeWidth={1.75} />
                <span>Current Frame Snapshot</span>
              </div>
              <pre className="max-h-36 overflow-auto rounded-md bg-inset border border-hairline p-2.5 font-mono-tabular text-[11px] text-primary">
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

            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-hairline text-[11px] text-muted">
              <Keyboard className="size-3.5 text-accent" strokeWidth={1.75} />
              <span>Shortcuts:</span>
              <Badge variant="mono">Space · Play/Pause</Badge>
              <Badge variant="mono">← / → · Step</Badge>
              <Badge variant="mono">Home / End · Jump</Badge>
              <Badge variant="mono">R · Reset</Badge>
            </div>
          </aside>
        </section>
      </div>

      <PlaybackDock
        playback={playback}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
      />
    </main>
  );
}
