import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  ALGORITHM_CATEGORIES,
  CURRICULUM_TRACKS,
  getAlgorithmBySlug,
  getAlgorithmsByCategory,
} from '@/algorithms/registry';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { AlgorithmCategoryId } from '@/types/visualization';

export interface SidebarNavProps {
  onNavigate?: () => void;
  className?: string;
}

export function SidebarNav({ onNavigate, className }: SidebarNavProps) {
  const { slug, categoryId } = useParams<{ slug?: string; categoryId?: string }>();
  const [filterText, setFilterText] = useState('');

  const activeAlgo = slug ? getAlgorithmBySlug(slug) : undefined;
  const activeCategory = activeAlgo?.category ?? (categoryId as AlgorithmCategoryId | undefined);

  const [expanded, setExpanded] = useState<Partial<Record<AlgorithmCategoryId, boolean>>>(() => ({
    'data-structures': true,
    sorting: true,
    ...(activeCategory ? { [activeCategory]: true } : {}),
  }));

  useEffect(() => {
    if (activeCategory) {
      setExpanded((prev) => (prev[activeCategory] ? prev : { ...prev, [activeCategory]: true }));
    }
  }, [activeCategory]);

  const normalizedFilter = filterText.trim().toLowerCase();

  const tracksWithCategories = useMemo(
    () =>
      CURRICULUM_TRACKS.map((track) => {
        const categories = ALGORITHM_CATEGORIES.filter((c) => c.track === track.id).map(
          (category) => {
            const allItems = getAlgorithmsByCategory(category.id);
            const filteredItems = normalizedFilter
              ? allItems.filter(
                  (item) =>
                    item.name.toLowerCase().includes(normalizedFilter) ||
                    item.id.toLowerCase().includes(normalizedFilter) ||
                    item.subcategory.toLowerCase().includes(normalizedFilter) ||
                    (item.paradigm?.toLowerCase().includes(normalizedFilter) ?? false)
                )
              : allItems;
            return {
              category,
              items: filteredItems,
              totalCount: allItems.length,
            };
          }
        );

        const visibleCategories =
          normalizedFilter.length > 0
            ? categories.filter((entry) => entry.items.length > 0)
            : categories;

        return {
          track,
          categories: visibleCategories,
        };
      }).filter((group) => group.categories.length > 0),
    [normalizedFilter]
  );

  const toggleCategory = (id: AlgorithmCategoryId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <nav
      aria-label="Algorithm catalog navigation"
      className={cn('flex h-full flex-col bg-surface', className)}
    >
      <div className="p-3 border-b border-hairline">
        <div className="relative">
          <Search
            className="size-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <Input
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter by name, ID, paradigm..."
            aria-label="Filter sidebar algorithms"
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        {tracksWithCategories.map(({ track, categories }) => (
          <div key={track.id} className="space-y-1">
            <div className="px-2 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
              {track.label}
            </div>

            {categories.map(({ category, items, totalCount }) => {
              const isOpen =
                normalizedFilter.length > 0 ? items.length > 0 : Boolean(expanded[category.id]);

              return (
                <div key={category.id} className="space-y-0.5">
                  <div className="flex items-center justify-between px-2 py-1.5 rounded-sm hover:bg-elevated/70">
                    <button
                      type="button"
                      onClick={() => toggleCategory(category.id)}
                      aria-expanded={isOpen}
                      className={cn(
                        'flex flex-1 items-center gap-1.5 text-left text-xs font-semibold tracking-[0.02em] cursor-pointer',
                        activeCategory === category.id
                          ? 'text-accent'
                          : 'text-secondary hover:text-primary'
                      )}
                    >
                      {isOpen ? (
                        <ChevronDown className="size-3.5 text-muted shrink-0" strokeWidth={1.75} />
                      ) : (
                        <ChevronRight className="size-3.5 text-muted shrink-0" strokeWidth={1.75} />
                      )}
                      <span className="truncate">{category.shortTitle}</span>
                    </button>
                    <Link
                      to={`/category/${category.id}`}
                      onClick={onNavigate}
                      className="font-mono-tabular text-[10px] text-muted hover:text-accent px-1.5 py-0.5 rounded-sm bg-inset border border-hairline"
                      title={`View all ${category.title}`}
                    >
                      {totalCount}
                    </Link>
                  </div>

                  {isOpen ? (
                    <ul className="space-y-0.5 pl-2">
                      {items.map((algo) => {
                        const isCurrent = slug === algo.slug;
                        return (
                          <li key={algo.id}>
                            <Link
                              to={`/visualize/${algo.slug}`}
                              onClick={onNavigate}
                              aria-current={isCurrent ? 'page' : undefined}
                              className={cn(
                                'group relative flex items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-xs transition-colors duration-150',
                                isCurrent
                                  ? 'bg-elevated text-primary font-medium'
                                  : 'text-secondary hover:text-primary hover:bg-elevated/60'
                              )}
                            >
                              {isCurrent ? (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0 top-1 bottom-1 w-[2.5px] rounded-pill bg-accent"
                                />
                              ) : null}
                              <div className="min-w-0 flex items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  title={
                                    algo.source === 'repo'
                                      ? 'From algorithms-with-js'
                                      : 'Added curriculum'
                                  }
                                  className={cn(
                                    'size-1.5 rounded-pill shrink-0',
                                    algo.source === 'repo' ? 'bg-viz-found' : 'bg-viz-active'
                                  )}
                                />
                                <span className="font-mono-tabular text-[10px] text-muted shrink-0">
                                  {algo.id}
                                </span>
                                <span className="truncate">{algo.name}</span>
                              </div>
                              <span className="font-mono-tabular text-[10px] text-muted shrink-0">
                                {algo.complexity.timeAverage}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
