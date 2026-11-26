import { useState } from 'react';
import {
  ChevronRight,
  Cpu,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from 'lucide-react';
import { Link, Outlet, useParams } from 'react-router-dom';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  getAlgorithmBySlug,
} from '@/algorithms/registry';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { SidebarNav } from '@/components/layout/SidebarNav';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function StudioShell() {
  const { slug, categoryId } = useParams<{ slug?: string; categoryId?: string }>();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const activeAlgo = slug ? getAlgorithmBySlug(slug) : undefined;
  const activeCategoryMeta = ALGORITHM_CATEGORIES.find(
    (cat) => cat.id === (activeAlgo?.category ?? categoryId)
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white dark:text-[#090A0D] shadow-md"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 h-14 bg-surface/90 backdrop-blur-md border-b border-hairline px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="lg:hidden size-8"
                aria-label="Open navigation menu"
              >
                <Menu className="size-4" strokeWidth={1.75} />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 gap-0">
              <SheetHeader className="px-4 pt-4 pb-3 border-b border-hairline shrink-0">
                <SheetTitle>AlgoStudio Catalog</SheetTitle>
                <SheetDescription className="text-xs">
                  {ALGORITHM_REGISTRY.length} interactive visualizers
                </SheetDescription>
              </SheetHeader>
              <SidebarNav
                onNavigate={() => setMobileMenuOpen(false)}
                className="flex-1 min-h-0 overflow-hidden"
              />
            </SheetContent>
          </Sheet>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex size-8"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="size-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            )}
          </Button>

          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md px-2 py-1 hover:bg-elevated transition-colors shrink-0"
          >
            <span className="size-6 rounded-sm bg-accent/15 border border-accent/35 flex items-center justify-center text-accent">
              <Cpu className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-[-0.02em] text-primary">
              AlgoStudio
            </span>
          </Link>

          <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs text-muted min-w-0 pl-1">
            <ChevronRight className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <Link to="/" className="hover:text-primary transition-colors">
              Hub
            </Link>
            {activeCategoryMeta ? (
              <>
                <ChevronRight className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <Link
                  to={`/category/${activeCategoryMeta.id}`}
                  className="hover:text-primary transition-colors truncate"
                >
                  {activeCategoryMeta.shortTitle}
                </Link>
              </>
            ) : null}
            {activeAlgo ? (
              <>
                <ChevronRight className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-primary font-medium truncate">{activeAlgo.name}</span>
              </>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open command palette"
            className="inline-flex items-center gap-2.5 h-8 rounded-md bg-inset px-2.5 text-xs text-muted border border-hairline hover:border-strong hover:text-primary transition-colors cursor-pointer"
          >
            <Search className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Search algorithms...</span>
            <kbd className="font-mono-tabular rounded-sm bg-surface px-1.5 py-0.5 text-[10px] text-secondary border border-hairline">
              ⌘K
            </kbd>
          </button>

          <Badge variant="mono" className="hidden xl:inline-flex">
            {ALGORITHM_REGISTRY.length} Visualizers
          </Badge>

          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {!sidebarCollapsed ? (
          <aside className="hidden lg:block w-[272px] shrink-0 border-r border-hairline bg-surface sticky top-14 h-[calc(100vh-3.5rem)]">
            <SidebarNav />
          </aside>
        ) : null}

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 studio-dot-grid focus:outline-none">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}
