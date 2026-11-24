import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Binary,
  Boxes,
  Compass,
  GitFork,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  getAlgorithmsByCategory,
} from '@/algorithms/registry';
import { AmbientDotCanvas } from '@/components/hub/AmbientDotCanvas';
import { SpotlightBentoCard } from '@/components/hub/SpotlightBentoCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EASE_OUT_STRONG } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { AlgorithmCategoryId, AlgorithmDefinition, StagePayload } from '@/types/visualization';

type OriginFilter = 'all' | 'repo' | 'added';
type ComplexityFilter = 'all' | 'sublinear' | 'linear' | 'nlogn' | 'poly' | 'graph-dp';

const COMPLEXITY_FILTERS: readonly { id: ComplexityFilter; label: string }[] = [
  { id: 'all', label: 'All Complexities' },
  { id: 'sublinear', label: 'O(1) / O(log n)' },
  { id: 'linear', label: 'O(n) / O(n+k)' },
  { id: 'nlogn', label: 'O(n log n)' },
  { id: 'poly', label: 'O(n²) / O(n³)' },
  { id: 'graph-dp', label: 'Graph / DP / Matrix' },
];

function matchesComplexityTier(
  algo: AlgorithmDefinition<unknown, StagePayload>,
  tier: ComplexityFilter
): boolean {
  if (tier === 'all') {
    return true;
  }
  const avg = algo.complexity.timeAverage.toLowerCase();
  switch (tier) {
    case 'sublinear':
      return avg === 'o(1)' || avg.includes('log n') && !avg.includes('n log');
    case 'linear':
      return avg === 'o(n)' || avg.includes('o(n +') || avg.includes('o(d(n') || avg.includes('o(l)');
    case 'nlogn':
      return avg.includes('n log');
    case 'poly':
      return avg.includes('n²') || avg.includes('n³') || avg.includes('n!') || avg.includes('2.81');
    case 'graph-dp':
      return avg.includes('v') || avg.includes('w') || avg.includes('m · n') || avg.includes('ra');
  }
}

const FEATURED_SLUGS: Record<AlgorithmCategoryId, readonly { slug: string; label: string }[]> = {
  sorting: [
    { slug: 'bubble-sort', label: 'Bubble Sort' },
    { slug: 'quick-sort', label: 'Quick Sort' },
    { slug: 'merge-sort', label: 'Merge Sort' },
    { slug: 'radix-sort', label: 'Radix Sort' },
  ],
  searching: [
    { slug: 'binary-search', label: 'Binary Search' },
    { slug: 'knuth-morris-pratt', label: 'KMP' },
    { slug: 'z-algorithm', label: 'Z-Algorithm' },
    { slug: 'a-star-search', label: 'A* Search' },
  ],
  'data-structures': [
    { slug: 'binary-min-heap', label: 'Min-Heap' },
    { slug: 'avl-tree', label: 'AVL Tree' },
    { slug: 'trie', label: 'Trie' },
    { slug: 'union-find', label: 'Union-Find' },
  ],
  problems: [
    { slug: 'dijkstra', label: 'Dijkstra' },
    { slug: 'knapsack-01', label: '0/1 Knapsack' },
    { slug: 'strassen-multiply', label: 'Strassen' },
    { slug: 'n-queens', label: 'N-Queens' },
  ],
};

function DomainVisualGlyph({ categoryId }: { categoryId: AlgorithmCategoryId }) {
  switch (categoryId) {
    case 'sorting':
      return (
        <div className="h-20 rounded-md bg-inset border border-hairline px-3 pb-2.5 pt-3 flex items-end gap-1.5">
          {[
            { h: '36%', tone: 'bg-viz-sorted' },
            { h: '52%', tone: 'bg-viz-sorted' },
            { h: '88%', tone: 'bg-viz-compare' },
            { h: '64%', tone: 'bg-viz-swap' },
            { h: '44%', tone: 'bg-viz-default' },
            { h: '96%', tone: 'bg-viz-active' },
            { h: '72%', tone: 'bg-viz-default' },
          ].map((bar, idx) => (
            <span
              key={idx}
              style={{ height: bar.h }}
              className={cn('flex-1 rounded-t-[3px]', bar.tone)}
            />
          ))}
        </div>
      );
    case 'searching':
      return (
        <div className="h-20 rounded-md bg-inset border border-hairline px-3 flex items-center justify-center gap-1.5">
          {[3, 7, 11, 15, 19, 23].map((val, idx) => (
            <span
              key={val}
              className={cn(
                'font-mono-tabular flex-1 h-9 rounded-sm border text-[11px] font-semibold flex items-center justify-center',
                idx < 2
                  ? 'bg-viz-eliminated border-hairline text-muted opacity-45'
                  : idx === 3
                    ? 'bg-viz-found/18 border-viz-found text-viz-found'
                    : idx === 2 || idx === 5
                      ? 'bg-viz-active/15 border-viz-active/45 text-viz-active'
                      : 'bg-surface border-hairline text-secondary'
              )}
            >
              {val}
            </span>
          ))}
        </div>
      );
    case 'data-structures':
      return (
        <div className="h-20 rounded-md bg-inset border border-hairline px-3 flex items-center justify-center">
          <svg viewBox="0 0 220 64" className="w-full h-16" aria-hidden="true">
            <line x1="110" y1="16" x2="64" y2="46" stroke="currentColor" className="text-strong" strokeWidth="1.5" />
            <line x1="110" y1="16" x2="156" y2="46" stroke="currentColor" className="text-strong" strokeWidth="1.5" />
            <line x1="64" y1="46" x2="36" y2="56" stroke="currentColor" className="text-hairline" strokeWidth="1.5" />
            <circle cx="110" cy="16" r="10" className="fill-viz-pivot/20 stroke-viz-pivot" strokeWidth="1.5" />
            <circle cx="64" cy="46" r="9" className="fill-viz-active/20 stroke-viz-active" strokeWidth="1.5" />
            <circle cx="156" cy="46" r="9" className="fill-viz-found/20 stroke-viz-found" strokeWidth="1.5" />
            <circle cx="36" cy="56" r="5" className="fill-surface stroke-strong" strokeWidth="1.2" />
            <text x="110" y="19" textAnchor="middle" className="fill-primary font-mono text-[8px] font-semibold">1</text>
            <text x="64" y="49" textAnchor="middle" className="fill-primary font-mono text-[8px] font-semibold">5</text>
            <text x="156" y="49" textAnchor="middle" className="fill-primary font-mono text-[8px] font-semibold">6</text>
          </svg>
        </div>
      );
    case 'problems':
      return (
        <div className="h-20 rounded-md bg-inset border border-hairline p-2.5 grid grid-cols-2 gap-2.5">
          <div className="grid grid-cols-4 gap-1">
            {[0, 1, 2, 3, 1, 2, 3, 4, 1, 2, 4, 5].map((cell, idx) => (
              <span
                key={idx}
                className={cn(
                  'font-mono-tabular rounded-[3px] text-[9px] flex items-center justify-center border',
                  idx === 11
                    ? 'bg-viz-found/18 border-viz-found text-viz-found font-semibold'
                    : idx === 6 || idx === 10
                      ? 'bg-viz-compare/15 border-viz-compare/45 text-viz-compare'
                      : 'bg-surface border-hairline text-muted'
                )}
              >
                {cell}
              </span>
            ))}
          </div>
          <svg viewBox="0 0 110 56" className="w-full h-full" aria-hidden="true">
            <line x1="18" y1="28" x2="54" y2="12" stroke="currentColor" className="text-viz-found" strokeWidth="2" />
            <line x1="54" y1="12" x2="92" y2="28" stroke="currentColor" className="text-viz-found" strokeWidth="2" />
            <line x1="18" y1="28" x2="54" y2="44" stroke="currentColor" className="text-strong" strokeWidth="1.2" />
            <line x1="54" y1="44" x2="92" y2="28" stroke="currentColor" className="text-strong" strokeWidth="1.2" />
            <circle cx="18" cy="28" r="7" className="fill-viz-active/20 stroke-viz-active" strokeWidth="1.5" />
            <circle cx="54" cy="12" r="7" className="fill-viz-found/20 stroke-viz-found" strokeWidth="1.5" />
            <circle cx="54" cy="44" r="6" className="fill-surface stroke-strong" strokeWidth="1.2" />
            <circle cx="92" cy="28" r="7" className="fill-viz-found/20 stroke-viz-found" strokeWidth="1.5" />
          </svg>
        </div>
      );
  }
}

function getCategoryIcon(id: AlgorithmCategoryId) {
  switch (id) {
    case 'sorting':
      return BarChart3;
    case 'searching':
      return Compass;
    case 'data-structures':
      return Boxes;
    case 'problems':
      return GitFork;
  }
}

export function HomePage() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [complexityFilter, setComplexityFilter] = useState<ComplexityFilter>('all');
  const [query, setQuery] = useState('');

  const repoCount = ALGORITHM_REGISTRY.filter((item) => item.source === 'repo').length;
  const addedCount = ALGORITHM_REGISTRY.length - repoCount;

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALGORITHM_REGISTRY.filter((algo) => {
      if (originFilter !== 'all' && algo.source !== originFilter) {
        return false;
      }
      if (!matchesComplexityTier(algo, complexityFilter)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        algo.name.toLowerCase().includes(q) ||
        algo.id.toLowerCase().includes(q) ||
        algo.subcategory.toLowerCase().includes(q) ||
        (algo.repoPath?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [originFilter, complexityFilter, query]);

  const enterProps = (delaySec: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.24, delay: delaySec, ease: EASE_OUT_STRONG },
        };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <section className="relative overflow-hidden studio-card p-6 sm:p-8 lg:p-10">
        <AmbientDotCanvas />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <motion.div {...enterProps(0)}>
              <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
                <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-mono-tabular text-[11px] font-medium uppercase tracking-wider text-accent">
                  Interactive Engineering Studio · {ALGORITHM_REGISTRY.length} Visualizers
                </span>
              </div>
            </motion.div>

            <motion.div {...enterProps(0.045)} className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-primary leading-[1.12]">
                Inspect every step, pointer, and state transition in motion.
              </h1>
              <p className="text-sm sm:text-base text-secondary leading-relaxed max-w-2xl">
                Built from{' '}
                <code className="font-mono-tabular text-xs bg-elevated px-1.5 py-0.5 rounded-sm border border-hairline text-primary">
                  alireza-abdii/algorithms-with-js
                </code>{' '}
                ({repoCount} original implementations) plus {addedCount} essential computer science
                foundations—powered by deterministic timelines, line-synced Shiki source, and
                keyboard-first playback.
              </p>
            </motion.div>

            <motion.div {...enterProps(0.085)} className="flex flex-wrap items-center gap-2.5">
              <Button asChild variant="primary" size="lg">
                <Link to="/visualize/bubble-sort">
                  Start with Bubble Sort
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="elevated" size="lg">
                <Link to="/visualize/dijkstra">Explore Dijkstra&apos;s Path</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/category/data-structures">Data Structures</Link>
              </Button>
            </motion.div>

            <motion.div
              {...enterProps(0.115)}
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2"
            >
              {[
                { label: 'Total Visualizers', value: String(ALGORITHM_REGISTRY.length), tone: 'text-primary' },
                { label: 'From Repo', value: String(repoCount), tone: 'text-viz-found' },
                { label: 'Curriculum Added', value: String(addedCount), tone: 'text-viz-active' },
                { label: 'Stage Renderers', value: '13', tone: 'text-viz-pivot' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md bg-elevated/85 border border-hairline px-3 py-2"
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                    {stat.label}
                  </div>
                  <div className={cn('font-mono-tabular text-lg font-bold mt-0.5', stat.tone)}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            {...enterProps(0.085)}
            className="lg:col-span-5 rounded-lg bg-surface/95 border border-strong p-4 space-y-3 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-hairline pb-2.5">
              <div className="flex items-center gap-2">
                <Terminal className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-mono-tabular text-xs font-medium text-primary">
                  Quick-Sort · Pivot Partition Trace
                </span>
              </div>
              <Badge variant="pivot">pivot = 23</Badge>
            </div>

            <div className="relative h-32 rounded-md bg-inset border border-hairline px-4 pb-3 pt-6 flex items-end gap-2">
              <div
                aria-hidden="true"
                className="absolute inset-x-3 bottom-[46%] border-t border-dashed border-viz-pivot/60"
              />
              {[
                { val: 12, h: '34%', cls: 'bg-viz-sorted' },
                { val: 7, h: '22%', cls: 'bg-viz-sorted' },
                { val: 23, h: '52%', cls: 'bg-viz-pivot' },
                { val: 34, h: '70%', cls: 'bg-viz-compare' },
                { val: 55, h: '94%', cls: 'bg-viz-active' },
                { val: 24, h: '56%', cls: 'bg-viz-default' },
              ].map((bar, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                  <span className="font-mono-tabular text-[10px] text-secondary">{bar.val}</span>
                  <span style={{ height: bar.h }} className={cn('w-full rounded-t-sm', bar.cls)} />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-secondary font-mono-tabular">
              <span>L6: if (arr[i] &lt; pivot) left.push(arr[i])</span>
              <span className="text-viz-found">O(n log n)</span>
            </div>
          </motion.div>
        </div>
      </section>

      <section aria-labelledby="bento-domains-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="bento-domains-heading"
              className="text-lg font-semibold tracking-tight text-primary"
            >
              Categorized Domains
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              Four structured learning tracks mapped to bespoke visual metaphors.
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-muted">
            Press ⌘K anywhere to jump directly
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
          {ALGORITHM_CATEGORIES.map((category, idx) => {
            const items = getAlgorithmsByCategory(category.id);
            const catRepo = items.filter((i) => i.source === 'repo').length;
            const Icon = getCategoryIcon(category.id);
            const spanClass = idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
            const featured = FEATURED_SLUGS[category.id];

            return (
              <SpotlightBentoCard key={category.id} className={spanClass}>
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="size-8 rounded-md bg-elevated border border-hairline flex items-center justify-center text-accent">
                          <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <div>
                          <Link
                            to={`/category/${category.id}`}
                            className="text-base font-semibold text-primary hover:text-accent transition-colors"
                          >
                            {category.title}
                          </Link>
                          <div className="font-mono-tabular text-[11px] text-muted">
                            {catRepo} repo · {items.length - catRepo} added
                          </div>
                        </div>
                      </div>
                      <Badge variant="mono">{items.length}</Badge>
                    </div>

                    <p className="text-xs text-secondary leading-relaxed">
                      {category.description}
                    </p>

                    <DomainVisualGlyph categoryId={category.id} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {featured.map((chip) => (
                        <Link
                          key={chip.slug}
                          to={`/visualize/${chip.slug}`}
                          className="rounded-pill bg-inset px-2.5 py-0.5 text-[11px] text-secondary border border-hairline hover:border-strong hover:text-primary transition-colors"
                        >
                          {chip.label}
                        </Link>
                      ))}
                    </div>

                    <Link
                      to={`/category/${category.id}`}
                      className="inline-flex items-center gap-1 font-mono-tabular text-xs font-medium text-accent hover:underline shrink-0"
                    >
                      All {items.length}
                      <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </SpotlightBentoCard>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="catalog-explorer-heading" className="studio-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-center gap-2">
            <Binary className="size-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <h2 id="catalog-explorer-heading" className="text-base font-semibold text-primary">
                Complete Catalog Explorer
              </h2>
              <p className="text-xs text-secondary">
                Filter across Big-O complexity tiers, repository origin, or algorithm keywords.
              </p>
            </div>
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
              placeholder="Search 76 visualizers..."
              aria-label="Search complete catalog"
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {COMPLEXITY_FILTERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setComplexityFilter(tier.id)}
                className={cn(
                  'rounded-pill px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer',
                  complexityFilter === tier.id
                    ? 'bg-accent text-white dark:text-[#090A0D] border-transparent font-semibold'
                    : 'bg-inset text-secondary border-hairline hover:text-primary'
                )}
              >
                {tier.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-pill bg-inset p-0.5 border border-hairline">
            {(
              [
                { id: 'all', label: `All (${ALGORITHM_REGISTRY.length})` },
                { id: 'repo', label: `Repo (${repoCount})` },
                { id: 'added', label: `Added (${addedCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOriginFilter(opt.id)}
                className={cn(
                  'rounded-pill px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer',
                  originFilter === opt.id
                    ? 'bg-surface text-primary shadow-xs border border-strong'
                    : 'text-muted hover:text-primary border border-transparent'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="rounded-md bg-inset border border-hairline py-10 text-center text-sm text-muted">
            No visualizers match the active filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredCatalog.map((algo) => (
              <Link
                key={algo.id}
                to={`/visualize/${algo.slug}`}
                className="rounded-md bg-elevated/70 hover:bg-elevated border border-hairline hover:border-strong p-3.5 transition-colors flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] font-semibold text-accent">
                      {algo.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={algo.source === 'repo' ? 'found' : 'active'}>
                        {algo.source === 'repo' ? 'Repo' : 'Added'}
                      </Badge>
                      <Badge variant="mono">{algo.complexity.timeAverage}</Badge>
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-primary">{algo.name}</h3>
                  <p className="text-xs text-secondary line-clamp-2 leading-relaxed">
                    {algo.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-hairline font-mono-tabular text-[11px] text-muted">
                  <span className="truncate">{algo.repoPath ?? algo.subcategory}</span>
                  <span className="text-accent shrink-0 ml-2">{algo.stageType}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
