import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ArrowRight, CornerDownLeft, Search, X } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ALGORITHM_CATEGORIES, ALGORITHM_REGISTRY, searchAlgorithms } from '@/algorithms/registry';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { AlgorithmCategoryId } from '@/types/visualization';

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PaletteFilter = AlgorithmCategoryId | 'all';

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PaletteFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  const results = useMemo(() => searchAlgorithms(query, category), [query, category]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else {
      setQuery('');
      setCategory('all');
    }
  }, [open]);

  useEffect(() => {
    const node = itemRefs.current.get(activeIndex);
    if (node) {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const selectAlgorithm = (slug: string) => {
    onOpenChange(false);
    navigate(`/visualize/${slug}`);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % results.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(results.length - 1);
        break;
      case 'Enter': {
        event.preventDefault();
        const target = results[activeIndex];
        if (target) {
          selectAlgorithm(target.slug);
        }
        break;
      }
      default:
        break;
    }
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs transition-none" />
        <DialogPrimitive.Content
          aria-label="Command palette"
          className={cn(
            'fixed left-1/2 top-[3dvh] sm:top-[12dvh] z-50 w-[calc(100%-1.25rem)] sm:w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2',
            'max-h-[86dvh] flex flex-col rounded-lg bg-elevated border border-strong shadow-2xl overflow-hidden transition-none',
            'focus-visible:outline-none'
          )}
        >
          <DialogPrimitive.Title className="sr-only">
            Search algorithms and data structures
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Type to filter across all {ALGORITHM_REGISTRY.length} algorithms, data structures, and
            problems.
          </DialogPrimitive.Description>

          <div className="flex items-center gap-2.5 border-b border-hairline px-3.5 sm:px-4 py-2.5 sm:py-3 bg-surface shrink-0">
            <Search className="size-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Jump to algorithm, ID (P02), or paradigm..."
              aria-label="Search algorithms"
              className="w-full bg-transparent text-base sm:text-sm text-primary placeholder:text-muted focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(0);
                }}
                aria-label="Clear search query"
                className="touch-target inline-flex items-center justify-center rounded-sm p-1 text-muted hover:text-primary hover:bg-elevated cursor-pointer"
              >
                <X className="size-4 sm:size-3.5" strokeWidth={1.75} />
              </button>
            ) : null}
            <kbd className="hidden sm:inline-block font-mono-tabular rounded-sm bg-inset px-1.5 py-0.5 text-[10px] text-muted border border-hairline shrink-0">
              ESC
            </kbd>
          </div>

          <div className="scroll-rail sm:flex-wrap items-center gap-1.5 px-3.5 sm:px-4 py-2 border-b border-hairline bg-inset shrink-0">
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setActiveIndex(0);
              }}
              className={cn(
                'shrink-0 rounded-pill px-3 py-1 sm:px-2.5 sm:py-0.5 text-xs sm:text-[11px] font-medium border cursor-pointer min-h-8 sm:min-h-0',
                category === 'all'
                  ? 'bg-accent text-white dark:text-[#090A0D] border-transparent'
                  : 'bg-surface text-secondary border-hairline hover:text-primary'
              )}
            >
              All ({ALGORITHM_REGISTRY.length})
            </button>
            {ALGORITHM_CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setActiveIndex(0);
                  }}
                  className={cn(
                    'shrink-0 rounded-pill px-3 py-1 sm:px-2.5 sm:py-0.5 text-xs sm:text-[11px] font-medium border cursor-pointer min-h-8 sm:min-h-0',
                    isSelected
                      ? 'bg-accent text-white dark:text-[#090A0D] border-transparent'
                      : 'bg-surface text-secondary border-hairline hover:text-primary'
                  )}
                >
                  {cat.shortTitle}
                </button>
              );
            })}
          </div>

          <div
            role="listbox"
            aria-label="Matching algorithms"
            className="flex-1 min-h-0 max-h-[55dvh] overflow-y-auto divide-y divide-hairline"
          >
            {results.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-muted">
                No visualizers found for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              results.map((algo, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={algo.id}
                    ref={(node) => {
                      if (node) {
                        itemRefs.current.set(index, node);
                      } else {
                        itemRefs.current.delete(index);
                      }
                    }}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectAlgorithm(algo.slug)}
                    className={cn(
                      'w-full text-left px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 sm:gap-3 cursor-pointer',
                      isActive ? 'bg-surface' : 'hover:bg-surface/60'
                    )}
                  >
                    <div className="min-w-0 flex items-center gap-2.5 sm:gap-3">
                      <span className="font-mono-tabular text-[11px] font-semibold text-accent w-7 sm:w-8 shrink-0">
                        {algo.id}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-primary truncate">{algo.name}</div>
                        <div className="font-mono-tabular text-[11px] text-muted truncate">
                          {algo.paradigm ? `${algo.paradigm} · ` : ''}
                          {algo.repoPath ?? algo.subcategory}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <Badge
                        variant={algo.source === 'repo' ? 'found' : 'active'}
                        className="hidden sm:inline-flex"
                      >
                        {algo.source === 'repo' ? 'Repo' : 'Added'}
                      </Badge>
                      <Badge variant="mono">{algo.complexity.timeAverage}</Badge>
                      {isActive ? (
                        <CornerDownLeft
                          className="hidden sm:block size-3.5 text-accent"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight
                          className="hidden sm:block size-3.5 text-muted opacity-40"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between px-3.5 sm:px-4 py-2 border-t border-hairline bg-surface text-[11px] text-muted shrink-0">
            <div className="hidden sm:flex items-center gap-3 font-mono-tabular">
              <span>↑↓ Navigate</span>
              <span>↵ Open</span>
              <span>Esc Close</span>
            </div>
            <span className="sm:hidden font-mono-tabular">Tap to open visualizer</span>
            <span className="font-mono-tabular">{results.length} results</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
