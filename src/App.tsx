import { useMemo, useState } from 'react';
import { Code2, Database, GitBranch, Search, Sparkles } from 'lucide-react';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  searchAlgorithms,
} from '@/algorithms/registry';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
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
      ALGORITHM_REGISTRY[0],
    [filteredAlgorithms, selectedSlug]
  );

  const sampleStep = useMemo(() => {
    if (!selectedAlgorithm) return null;
    const steps = selectedAlgorithm.generateSteps(selectedAlgorithm.defaultInput);
    return steps[0] ?? null;
  }, [selectedAlgorithm]);

  const repoCount = ALGORITHM_REGISTRY.filter((item) => item.source === 'repo').length;
  const addedCount = ALGORITHM_REGISTRY.length - repoCount;

  return (
    <main className="min-h-screen bg-canvas studio-dot-grid text-primary px-5 py-8 transition-colors duration-200 ease-out">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="studio-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
              <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular text-[11px] font-medium tracking-wider uppercase text-accent">
                Step 04 · VisualizationStep Schema &amp; Registry ({ALGORITHM_REGISTRY.length} Total)
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-primary">
              AlgoStudio Engine Registry
            </h1>
            <p className="text-sm text-secondary leading-relaxed">
              <span className="font-semibold text-primary">{themeLabel}</span>{' '}
              <span className="font-mono-tabular text-xs text-muted">({theme})</span> ·{' '}
              <span className="font-mono-tabular text-viz-found">{repoCount} repo</span> +{' '}
              <span className="font-mono-tabular text-viz-active">{addedCount} added</span> algorithms
              registered with strict discriminated-union{' '}
              <code className="font-mono-tabular text-xs bg-elevated px-1.5 py-0.5 rounded-sm border border-hairline">
                StagePayload
              </code>{' '}
              contracts.
            </p>
          </div>
          <ThemeToggle />
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 studio-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className={[
                    'rounded-pill px-3 py-1 text-xs font-medium border transition-colors cursor-pointer',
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
                        'rounded-pill px-3 py-1 text-xs font-medium border transition-colors cursor-pointer',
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

              <div className="relative w-full sm:w-56">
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

            <div className="max-h-[460px] overflow-y-auto divide-y divide-hairline rounded-md border border-hairline bg-inset">
              {filteredAlgorithms.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted">
                  No algorithms match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filteredAlgorithms.map((algo) => {
                  const isSelected = selectedAlgorithm?.slug === algo.slug;
                  return (
                    <button
                      key={algo.id}
                      type="button"
                      onClick={() => setSelectedSlug(algo.slug)}
                      className={[
                        'w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer',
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
                          {algo.repoPath ?? algo.subcategory} · stage: {algo.stageType}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant={algo.source === 'repo' ? 'found' : 'active'}>
                          {algo.source === 'repo' ? 'Repo' : 'Added'}
                        </Badge>
                        <Badge variant="mono">{algo.complexity.timeAverage}</Badge>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <aside className="lg:col-span-5 studio-card p-5 space-y-4">
            {selectedAlgorithm ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">{selectedAlgorithm.id}</Badge>
                      <Badge variant="mono">{selectedAlgorithm.stageType}</Badge>
                    </div>
                    <h2 className="text-lg font-semibold text-primary mt-2">
                      {selectedAlgorithm.name}
                    </h2>
                    <p className="text-xs text-secondary mt-1 leading-relaxed">
                      {selectedAlgorithm.summary}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-md bg-inset p-2.5 border border-hairline">
                    <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                      Time (Best / Avg / Worst)
                    </div>
                    <div className="font-mono-tabular text-xs text-primary mt-1">
                      {selectedAlgorithm.complexity.timeBest} /{' '}
                      {selectedAlgorithm.complexity.timeAverage} /{' '}
                      {selectedAlgorithm.complexity.timeWorst}
                    </div>
                  </div>
                  <div className="rounded-md bg-inset p-2.5 border border-hairline">
                    <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                      Space &amp; Source
                    </div>
                    <div className="font-mono-tabular text-xs text-primary mt-1 flex items-center gap-1.5">
                      <GitBranch className="size-3 text-viz-found" strokeWidth={1.75} />
                      {selectedAlgorithm.complexity.space} · {selectedAlgorithm.source}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted uppercase tracking-wider">
                    <Code2 className="size-3.5" strokeWidth={1.75} />
                    <span>Baseline Source Contract</span>
                  </div>
                  <pre className="rounded-md bg-inset border border-hairline p-3 font-mono-tabular text-[11px] text-secondary overflow-x-auto">
                    {selectedAlgorithm.code}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-muted uppercase tracking-wider">
                    <Database className="size-3.5" strokeWidth={1.75} />
                    <span>Immutable VisualizationStep[0]</span>
                  </div>
                  <pre className="max-h-52 overflow-auto rounded-md bg-inset border border-hairline p-3 font-mono-tabular text-[11px] text-primary">
                    {JSON.stringify(sampleStep, null, 2)}
                  </pre>
                </div>
              </>
            ) : null}
          </aside>
        </section>
      </div>
    </main>
  );
}
