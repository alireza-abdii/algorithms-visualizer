import { ArrowRight, Layers, Sparkles } from 'lucide-react';
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  getAlgorithmsByCategory,
} from '@/algorithms/registry';
import { StudioShell } from '@/components/layout/StudioShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { VisualizerPage } from '@/pages/VisualizerPage';
import type { AlgorithmCategoryId } from '@/types/visualization';

function DirectoryOverviewPage() {
  const repoCount = ALGORITHM_REGISTRY.filter((item) => item.source === 'repo').length;
  const addedCount = ALGORITHM_REGISTRY.length - repoCount;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 space-y-6">
      <section className="studio-card p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
          <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
          <span className="font-mono-tabular text-[11px] font-medium uppercase tracking-wider text-accent">
            Step 09 · Studio Router &amp; Categorized Workspace
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-primary">
          AlgoStudio — Algorithm &amp; Data Structure Visualizer
        </h1>
        <p className="text-sm text-secondary max-w-3xl leading-relaxed">
          Select any algorithm from the collapsible sidebar or press{' '}
          <kbd className="font-mono-tabular rounded-sm bg-inset px-1.5 py-0.5 text-xs border border-hairline text-primary">
            ⌘K
          </kbd>{' '}
          / <kbd className="font-mono-tabular rounded-sm bg-inset px-1.5 py-0.5 text-xs border border-hairline text-primary">Ctrl+K</kbd>{' '}
          to jump instantly across{' '}
          <span className="font-mono-tabular text-viz-found">{repoCount} repository</span> and{' '}
          <span className="font-mono-tabular text-viz-active">{addedCount} curriculum</span> visualizers.
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button asChild variant="primary">
            <Link to="/visualize/bubble-sort">
              Launch Bubble Sort Studio
              <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/visualize/dijkstra">Jump to Dijkstra&apos;s Algorithm</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ALGORITHM_CATEGORIES.map((category) => {
          const items = getAlgorithmsByCategory(category.id);
          const categoryRepoCount = items.filter((i) => i.source === 'repo').length;
          return (
            <Link
              key={category.id}
              to={`/category/${category.id}`}
              className="studio-card p-5 space-y-3 hover:border-strong transition-colors block"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                  <h2 className="text-base font-semibold text-primary">{category.title}</h2>
                </div>
                <Badge variant="mono">{items.length} total</Badge>
              </div>
              <p className="text-xs text-secondary leading-relaxed">{category.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-hairline font-mono-tabular text-[11px] text-muted">
                <span>{categoryRepoCount} repo · {items.length - categoryRepoCount} added</span>
                <span className="text-accent inline-flex items-center gap-1">
                  Explore <ArrowRight className="size-3" strokeWidth={1.75} />
                </span>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

function CategoryDirectoryView() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const meta = ALGORITHM_CATEGORIES.find((item) => item.id === categoryId);

  if (!meta) {
    return <Navigate to="/" replace />;
  }

  const algorithms = getAlgorithmsByCategory(meta.id as AlgorithmCategoryId);

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 space-y-6">
      <header className="studio-card p-6 space-y-2">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Badge variant="accent">{meta.shortTitle}</Badge>
          <Badge variant="mono">{algorithms.length} Visualizers</Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-primary">{meta.title}</h1>
        <p className="text-sm text-secondary">{meta.description}</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {algorithms.map((algo) => (
          <Link
            key={algo.id}
            to={`/visualize/${algo.slug}`}
            className="studio-card p-4 space-y-2.5 hover:border-strong transition-colors flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-accent">{algo.id}</span>
                <Badge variant={algo.source === 'repo' ? 'found' : 'active'}>
                  {algo.source === 'repo' ? 'Repo' : 'Added'}
                </Badge>
              </div>
              <h2 className="text-sm font-semibold text-primary">{algo.name}</h2>
              <p className="text-xs text-secondary line-clamp-2 leading-relaxed">{algo.summary}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-hairline font-mono-tabular text-[11px] text-muted">
              <span>{algo.stageType}</span>
              <span>{algo.complexity.timeAverage}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<StudioShell />}>
          <Route index element={<DirectoryOverviewPage />} />
          <Route path="/category/:categoryId" element={<CategoryDirectoryView />} />
          <Route path="/visualize/:slug" element={<VisualizerPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
