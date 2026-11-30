import {
  ArrowRight,
  BarChart3,
  Binary,
  Boxes,
  Compass,
  Cpu,
  Grid3X3,
  Network,
  ScanText,
  Search,
  Sigma,
  Sparkles,
  Split,
  Terminal,
  Zap,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  CURRICULUM_TRACKS,
  getAlgorithmsByCategory,
} from '@/algorithms/registry';
import { AmbientDotCanvas } from '@/components/hub/AmbientDotCanvas';
import { SpotlightBentoCard } from '@/components/hub/SpotlightBentoCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EASE_OUT_STRONG } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type {
  AlgorithmCategoryId,
  AlgorithmDefinition,
  AlgorithmParadigm,
  StagePayload,
} from '@/types/visualization';

type OriginFilter = 'all' | 'repo' | 'added';
type ComplexityFilter = 'all' | 'sublinear' | 'linear' | 'nlogn' | 'poly' | 'graph-dp';
type ParadigmFilter = 'all' | AlgorithmParadigm;

const COMPLEXITY_FILTERS: readonly { id: ComplexityFilter; label: string }[] = [
  { id: 'all', label: 'All Complexities' },
  { id: 'sublinear', label: 'O(1) / O(log n)' },
  { id: 'linear', label: 'O(n) / O(n+k)' },
  { id: 'nlogn', label: 'O(n log n)' },
  { id: 'poly', label: 'O(n²) / O(n³)' },
  { id: 'graph-dp', label: 'Graph / DP / Matrix' },
];

const PARADIGM_FILTER_OPTIONS: readonly ParadigmFilter[] = [
  'all',
  'Data Structure',
  'Comparison / Scan',
  'Divide & Conquer',
  'Dynamic Programming',
  'Greedy',
  'Graph Traversal',
  'Shortest Path / MST',
  'Two-Pointers',
  'Sliding Window',
  'Hashing & Sets',
  'Interval Probe',
  'String Automata',
  'Backtracking & Math',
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
      return avg === 'o(1)' || (avg.includes('log') && !avg.includes('n log')) || avg.includes('α');
    case 'linear':
      return (
        avg === 'o(n)' ||
        avg.includes('o(n +') ||
        avg.includes('o(d(n') ||
        avg.includes('o(l)') ||
        avg.includes('o(n / m)')
      );
    case 'nlogn':
      return avg.includes('n log');
    case 'poly':
      return avg.includes('n²') || avg.includes('n³') || avg.includes('n!') || avg.includes('2.81');
    case 'graph-dp':
      return avg.includes('v') || avg.includes('w') || avg.includes('m · n') || avg.includes('ra');
  }
}

const FEATURED_SLUGS: Record<AlgorithmCategoryId, readonly { slug: string; label: string }[]> = {
  'data-structures': [
    { slug: 'avl-tree', label: 'AVL Tree' },
    { slug: 'binary-min-heap', label: 'Min-Heap' },
    { slug: 'hash-table', label: 'Hash Table' },
    { slug: 'union-find', label: 'Union-Find' },
  ],
  sorting: [
    { slug: 'quick-sort', label: 'Quick Sort' },
    { slug: 'merge-sort', label: 'Merge Sort' },
    { slug: 'heap-sort', label: 'Heap Sort' },
    { slug: 'radix-sort', label: 'Radix Sort' },
  ],
  searching: [
    { slug: 'binary-search', label: 'Binary Search' },
    { slug: 'interpolation-search', label: 'Interpolation' },
    { slug: 'exponential-search', label: 'Exponential' },
    { slug: 'ternary-search', label: 'Ternary' },
  ],
  'arrays-hashing': [
    { slug: 'find-pairs', label: 'Two-Sum' },
    { slug: 'longest-unique-substring', label: 'Sliding Window' },
    { slug: 'container-with-most-water', label: 'Most Water' },
    { slug: 'valid-parentheses', label: 'Parentheses' },
  ],
  strings: [
    { slug: 'knuth-morris-pratt', label: 'KMP' },
    { slug: 'rabin-karp', label: 'Rabin-Karp' },
    { slug: 'z-algorithm', label: 'Z-Algorithm' },
    { slug: 'boyer-moore', label: 'Boyer-Moore' },
  ],
  graphs: [
    { slug: 'dijkstra', label: 'Dijkstra' },
    { slug: 'a-star-search', label: 'A* Search' },
    { slug: 'bellman-ford', label: 'Bellman-Ford' },
    { slug: 'kruskal-mst', label: 'Kruskal MST' },
  ],
  'dynamic-programming': [
    { slug: 'knapsack-01', label: '0/1 Knapsack' },
    { slug: 'lcs-length', label: 'LCS' },
    { slug: 'longest-increasing-subsequence', label: 'Dual LIS' },
    { slug: 'matrix-chain-order', label: 'Matrix Chain' },
  ],
  greedy: [
    { slug: 'greedy-activity-selector', label: 'Activity Selector' },
    { slug: 'huffman-coding', label: 'Huffman Tree' },
    { slug: 'epsilon-greedy', label: 'ε-Bandit' },
  ],
  'divide-and-conquer': [
    { slug: 'closest-pair-of-points', label: 'Closest Pair' },
    { slug: 'maximum-subarray', label: 'Max Subarray' },
    { slug: 'strassen-multiply', label: 'Strassen' },
  ],
  'math-backtracking': [
    { slug: 'n-queens', label: 'N-Queens' },
    { slug: 'sieve-of-eratosthenes', label: 'Prime Sieve' },
    { slug: 'extended-euclid', label: 'Extended Euclid' },
  ],
};

function getCategoryIcon(id: AlgorithmCategoryId) {
  switch (id) {
    case 'data-structures':
      return Boxes;
    case 'sorting':
      return BarChart3;
    case 'searching':
      return Compass;
    case 'arrays-hashing':
      return Cpu;
    case 'strings':
      return ScanText;
    case 'graphs':
      return Network;
    case 'dynamic-programming':
      return Grid3X3;
    case 'greedy':
      return Zap;
    case 'divide-and-conquer':
      return Split;
    case 'math-backtracking':
      return Sigma;
  }
}

export function HomePage() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [complexityFilter, setComplexityFilter] = useState<ComplexityFilter>('all');
  const [paradigmFilter, setParadigmFilter] = useState<ParadigmFilter>('all');
  const [query, setQuery] = useState('');

  const repoCount = ALGORITHM_REGISTRY.filter((item) => item.source === 'repo').length;
  const addedCount = ALGORITHM_REGISTRY.length - repoCount;

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALGORITHM_REGISTRY.filter((algo) => {
      if (originFilter !== 'all' && algo.source !== originFilter) {
        return false;
      }
      if (paradigmFilter !== 'all' && algo.paradigm !== paradigmFilter) {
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
        (algo.paradigm?.toLowerCase().includes(q) ?? false) ||
        (algo.repoPath?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [originFilter, complexityFilter, paradigmFilter, query]);

  const enterProps = (delaySec: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.24, delay: delaySec, ease: EASE_OUT_STRONG },
        };

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 py-5 sm:py-8 space-y-7 sm:space-y-10">
      <section className="relative overflow-hidden studio-card p-4 sm:p-8 lg:p-10">
        <AmbientDotCanvas />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <motion.div {...enterProps(0)}>
              <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-2.5 sm:px-3 py-1 border border-hairline max-w-full">
                <Sparkles
                  className="size-3.5 text-accent shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="font-mono-tabular text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-accent truncate">
                  3 Tracks · 10 Domains · {ALGORITHM_REGISTRY.length} Visualizers
                </span>
              </div>
            </motion.div>

            <motion.div {...enterProps(0.045)} className="space-y-2.5 sm:space-y-3">
              <h1 className="text-[clamp(1.5rem,1.1rem+2.2vw,2.35rem)] font-bold tracking-[-0.03em] text-primary leading-[1.12]">
                Master algorithms through invariants, paradigms, and live state motion.
              </h1>
              <p className="text-sm sm:text-base text-secondary leading-relaxed max-w-2xl">
                Built from{' '}
                <code className="font-mono-tabular text-xs bg-elevated px-1.5 py-0.5 rounded-sm border border-hairline text-primary">
                  alireza-abdii/algorithms-with-js
                </code>{' '}
                ({repoCount} original implementations) plus {addedCount} essential computer science
                pillars—organized by foundational structures, domain mechanics, and design
                paradigms.
              </p>
            </motion.div>

            <motion.div
              {...enterProps(0.085)}
              className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5"
            >
              <Button asChild variant="primary" size="lg" className="col-span-2 sm:col-span-1">
                <Link to="/category/data-structures">
                  Start Track I: Foundations
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="elevated" size="lg" className="w-full sm:w-auto">
                <Link to="/category/graphs">Graphs &amp; Paths</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link to="/category/dynamic-programming">Dynamic Prog.</Link>
              </Button>
            </motion.div>

            <motion.div
              {...enterProps(0.115)}
              className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 pt-1 sm:pt-2"
            >
              {[
                {
                  label: 'Total Visualizers',
                  value: String(ALGORITHM_REGISTRY.length),
                  tone: 'text-primary',
                },
                {
                  label: 'CS Domains',
                  value: String(ALGORITHM_CATEGORIES.length),
                  tone: 'text-viz-active',
                },
                { label: 'From Repo', value: String(repoCount), tone: 'text-viz-found' },
                { label: 'Stage Renderers', value: '13', tone: 'text-viz-pivot' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-md bg-elevated/85 border border-hairline px-3 py-2"
                >
                  <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">
                    {stat.label}
                  </div>
                  <div
                    className={cn(
                      'font-mono-tabular text-base sm:text-lg font-bold mt-0.5',
                      stat.tone
                    )}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            {...enterProps(0.085)}
            className="hidden md:block lg:col-span-5 rounded-lg bg-surface/95 border border-strong p-4 space-y-3 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-hairline pb-2.5">
              <div className="flex items-center gap-2">
                <Terminal className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-mono-tabular text-xs font-medium text-primary">
                  Quick-Sort · Divide &amp; Conquer Trace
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
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                >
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

      <div className="space-y-8">
        {CURRICULUM_TRACKS.map((track) => {
          const trackCategories = ALGORITHM_CATEGORIES.filter((c) => c.track === track.id);
          const trackCount = trackCategories.reduce(
            (sum, c) => sum + getAlgorithmsByCategory(c.id).length,
            0
          );

          return (
            <section key={track.id} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-hairline pb-2.5">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-primary">{track.label}</h2>
                  <p className="text-xs text-secondary mt-0.5">{track.subtitle}</p>
                </div>
                <Badge variant="mono">{trackCount} visualizers</Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {trackCategories.map((category) => {
                  const items = getAlgorithmsByCategory(category.id);
                  const catRepo = items.filter((i) => i.source === 'repo').length;
                  const Icon = getCategoryIcon(category.id);
                  const featured = FEATURED_SLUGS[category.id];

                  return (
                    <SpotlightBentoCard key={category.id}>
                      <div className="flex h-full flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="size-8 rounded-md bg-elevated border border-hairline flex items-center justify-center text-accent shrink-0">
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
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-hairline">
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

                          <div className="flex items-center justify-between text-[11px] text-muted font-mono-tabular">
                            <span className="truncate pr-2">{category.primaryStages}</span>
                            <Link
                              to={`/category/${category.id}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                            >
                              Explore
                              <ArrowRight
                                className="size-3.5"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </SpotlightBentoCard>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section
        aria-labelledby="catalog-explorer-heading"
        className="studio-card p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-center gap-2">
            <Binary className="size-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <h2 id="catalog-explorer-heading" className="text-base font-semibold text-primary">
                Complete Catalog &amp; Paradigm Explorer
              </h2>
              <p className="text-xs text-secondary">
                Cross-filter across algorithmic paradigms, Big-O tiers, and repository origin.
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
              className="pl-8 h-9 sm:h-8 text-base sm:text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <fieldset
            aria-label="Filter by algorithmic paradigm"
            className="scroll-rail sm:flex-wrap items-center gap-1.5 border-0 p-0 m-0 min-w-0"
          >
            {PARADIGM_FILTER_OPTIONS.map((pOpt) => (
              <button
                key={pOpt}
                type="button"
                onClick={() => setParadigmFilter(pOpt)}
                className={cn(
                  'shrink-0 rounded-pill px-3 py-1 sm:px-2.5 sm:py-0.5 text-xs sm:text-[11px] font-medium border transition-colors cursor-pointer min-h-8 sm:min-h-0',
                  paradigmFilter === pOpt
                    ? 'bg-viz-pivot text-white dark:text-[#090A0D] border-transparent font-semibold'
                    : 'bg-surface text-secondary border-hairline hover:text-primary'
                )}
              >
                {pOpt === 'all' ? 'All Paradigms' : pOpt}
              </button>
            ))}
          </fieldset>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 pt-1">
            <fieldset
              aria-label="Filter by time complexity"
              className="scroll-rail sm:flex-wrap items-center gap-1.5 border-0 p-0 m-0 min-w-0"
            >
              {COMPLEXITY_FILTERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setComplexityFilter(tier.id)}
                  className={cn(
                    'shrink-0 rounded-pill px-3 py-1 sm:px-2.5 sm:py-1 text-xs sm:text-[11px] font-medium border transition-colors cursor-pointer min-h-8 sm:min-h-0',
                    complexityFilter === tier.id
                      ? 'bg-accent text-white dark:text-[#090A0D] border-transparent font-semibold'
                      : 'bg-inset text-secondary border-hairline hover:text-primary'
                  )}
                >
                  {tier.label}
                </button>
              ))}
            </fieldset>

            <div className="flex items-center gap-1 rounded-pill bg-inset p-0.5 border border-hairline w-full sm:w-auto">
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
                    'flex-1 sm:flex-initial rounded-pill px-2.5 py-1 sm:py-0.5 text-xs sm:text-[11px] font-medium transition-colors cursor-pointer min-h-8 sm:min-h-0',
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
                      {algo.paradigm ? <Badge variant="pivot">{algo.paradigm}</Badge> : null}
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
