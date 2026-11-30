import { ArrowLeft, ArrowRight, Compass, FileCode2, Layers, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ALGORITHM_CATEGORIES, getAlgorithmsByCategory } from '@/algorithms/registry';
import { SpotlightBentoCard } from '@/components/hub/SpotlightBentoCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AlgorithmCategoryId, AlgorithmDefinition, StagePayload } from '@/types/visualization';

type OriginFilter = 'all' | 'repo' | 'added';

export function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [query, setQuery] = useState('');

  const meta = ALGORITHM_CATEGORIES.find((item) => item.id === categoryId);

  const allInCategory = useMemo(() => {
    if (!meta) {
      return [];
    }
    return getAlgorithmsByCategory(meta.id as AlgorithmCategoryId);
  }, [meta]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = allInCategory.filter((algo) => {
      if (originFilter !== 'all' && algo.source !== originFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        algo.name.toLowerCase().includes(q) ||
        algo.id.toLowerCase().includes(q) ||
        algo.subcategory.toLowerCase().includes(q) ||
        (algo.paradigm?.toLowerCase().includes(q) ?? false) ||
        (algo.repoPath?.toLowerCase().includes(q) ?? false)
      );
    });

    const groups = new Map<string, AlgorithmDefinition<unknown, StagePayload>[]>();
    for (const item of filtered) {
      const existing = groups.get(item.subcategory);
      if (existing) {
        existing.push(item);
      } else {
        groups.set(item.subcategory, [item]);
      }
    }
    return Array.from(groups.entries());
  }, [allInCategory, originFilter, query]);

  if (!meta) {
    return <Navigate to="/" replace />;
  }

  const repoCount = allInCategory.filter((item) => item.source === 'repo').length;
  const addedCount = allInCategory.length - repoCount;

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
      <header className="studio-card p-4 sm:p-6 space-y-3.5 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <Button asChild variant="ghost" size="sm" className="min-h-9 sm:min-h-0">
            <Link to="/">
              <ArrowLeft className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              Back to Hub
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="pivot">{meta.trackLabel}</Badge>
            <Badge variant="found">{repoCount} Repo</Badge>
            <Badge variant="active">{addedCount} Added</Badge>
            <Badge variant="mono">{allInCategory.length} Total</Badge>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[clamp(1.35rem,1.05rem+1.6vw,1.875rem)] font-bold tracking-[-0.025em] text-primary">
            {meta.title}
          </h1>
          <p className="text-sm text-secondary max-w-3xl leading-relaxed">{meta.description}</p>
          <div className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-muted pt-1">
            <Layers
              className="size-3.5 text-accent shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Primary Stages: {meta.primaryStages}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 pt-3 border-t border-hairline">
          <div className="flex items-center gap-1 rounded-pill bg-inset p-0.5 border border-hairline w-full sm:w-auto">
            {(
              [
                { id: 'all', label: `All (${allInCategory.length})` },
                { id: 'repo', label: `Repo (${repoCount})` },
                { id: 'added', label: `Added (${addedCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOriginFilter(opt.id)}
                className={cn(
                  'flex-1 sm:flex-initial rounded-pill px-2.5 py-1 sm:py-0.5 text-xs font-medium transition-colors cursor-pointer min-h-8 sm:min-h-0',
                  originFilter === opt.id
                    ? 'bg-surface text-primary shadow-xs border border-strong'
                    : 'text-muted hover:text-primary border border-transparent'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="size-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${meta.shortTitle.toLowerCase()}...`}
              aria-label={`Search ${meta.title}`}
              className="pl-8 h-9 sm:h-8 text-base sm:text-xs"
            />
          </div>
        </div>
      </header>

      {grouped.length === 0 ? (
        <div className="studio-card p-10 text-center text-sm text-muted">
          No algorithms match your filter in {meta.title}.
        </div>
      ) : (
        <div className="space-y-7">
          {grouped.map(([subcategory, items]) => (
            <section key={subcategory} className="space-y-3">
              <div className="flex items-center justify-between border-b border-hairline pb-2">
                <h2 className="text-sm font-semibold uppercase tracking-[0.06em] text-secondary">
                  {subcategory}
                </h2>
                <span className="font-mono-tabular text-xs text-muted">{items.length}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {items.map((algo) => (
                  <SpotlightBentoCard key={algo.id} to={`/visualize/${algo.slug}`}>
                    <div className="flex h-full flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-xs font-semibold text-accent">
                            {algo.id}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {algo.paradigm ? <Badge variant="pivot">{algo.paradigm}</Badge> : null}
                            <Badge variant="mono">{algo.complexity.timeAverage}</Badge>
                          </div>
                        </div>

                        <h3 className="text-sm font-semibold text-primary group-hover:text-accent transition-colors">
                          {algo.name}
                        </h3>
                        <p className="text-xs text-secondary leading-relaxed line-clamp-2">
                          {algo.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline font-mono-tabular text-[11px] text-muted">
                        <span className="inline-flex items-center gap-1 truncate">
                          {algo.repoPath ? (
                            <>
                              <FileCode2
                                className="size-3 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span className="truncate">{algo.repoPath}</span>
                            </>
                          ) : (
                            <>
                              <Compass
                                className="size-3 shrink-0"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                              <span>{algo.stageType}</span>
                            </>
                          )}
                        </span>
                        <ArrowRight
                          className="size-3.5 text-accent opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </SpotlightBentoCard>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
