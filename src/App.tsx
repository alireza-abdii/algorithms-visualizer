import { Layers, Palette, Sparkles } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useTheme } from '@/providers/ThemeProvider';

interface DomainSummary {
  title: string;
  repoCount: number;
  addedCount: number;
  stage: string;
}

interface VizTokenSwatch {
  name: string;
  cssVar: string;
  meaning: string;
  isBordered?: boolean;
  isDimmed?: boolean;
}

const DOMAINS: readonly DomainSummary[] = [
  { title: 'Sorting Algorithms', repoCount: 5, addedCount: 4, stage: 'ArrayBarStage' },
  { title: 'Searching Algorithms', repoCount: 12, addedCount: 3, stage: 'MemoryCell / Graph / String' },
  { title: 'Data Structures', repoCount: 3, addedCount: 7, stage: 'Linear / Tree / Hash' },
  { title: 'Algorithmic Problems', repoCount: 36, addedCount: 6, stage: 'Graph / DP Matrix / Geometry' },
];

const VIZ_TOKENS: readonly VizTokenSwatch[] = [
  { name: 'Default', cssVar: '--viz-default', meaning: 'Idle element', isBordered: true },
  { name: 'Active', cssVar: '--viz-active', meaning: 'Cursor / frame' },
  { name: 'Compare', cssVar: '--viz-compare', meaning: 'Probe pair' },
  { name: 'Swap', cssVar: '--viz-swap', meaning: 'Mutation / relax' },
  { name: 'Pivot', cssVar: '--viz-pivot', meaning: 'Anchor / DP key' },
  { name: 'Found', cssVar: '--viz-found', meaning: 'Match / memo hit' },
  { name: 'Sorted', cssVar: '--viz-sorted', meaning: 'Settled lock' },
  { name: 'Eliminated', cssVar: '--viz-eliminated', meaning: 'Pruned range', isDimmed: true },
];

export function App() {
  const { theme, themeLabel } = useTheme();
  const totalRepo = DOMAINS.reduce((sum, domain) => sum + domain.repoCount, 0);
  const totalAdded = DOMAINS.reduce((sum, domain) => sum + domain.addedCount, 0);

  return (
    <main className="min-h-screen bg-canvas studio-dot-grid text-primary flex items-center justify-center px-5 py-10 transition-colors duration-200 ease-out">
      <section className="studio-card w-full max-w-4xl p-6 sm:p-8 space-y-7">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
              <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular text-[11px] font-medium tracking-wider uppercase text-accent">
                Step 02 · Dual Theme &amp; Tailwind v4
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-primary">
              AlgoStudio
            </h1>
            <p className="text-sm text-secondary max-w-2xl leading-relaxed">
              Active preset: <span className="font-semibold text-primary">{themeLabel}</span>{' '}
              <span className="font-mono-tabular text-xs text-muted">({theme} mode)</span> ·{' '}
              <code className="font-mono-tabular text-xs bg-elevated px-1.5 py-0.5 rounded-sm border border-hairline">
                alireza-abdii/algorithms-with-js
              </code>{' '}
              ({totalRepo} repo + {totalAdded} added = {totalRepo + totalAdded} visualizers).
            </p>
          </div>

          <ThemeToggle />
        </header>

        <section aria-labelledby="domains-heading" className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            <Layers className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <h2 id="domains-heading">Categorized Algorithm Domains</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DOMAINS.map((domain) => (
              <article
                key={domain.title}
                className="rounded-md bg-elevated border border-hairline p-4 transition-colors duration-150 hover:border-strong"
              >
                <h3 className="text-sm font-semibold text-primary">{domain.title}</h3>
                <p className="font-mono-tabular text-xs text-viz-found mt-1.5">
                  {domain.repoCount + domain.addedCount} visualizers
                </p>
                <p className="font-mono-tabular text-[11px] text-muted mt-0.5">
                  {domain.repoCount} repo · {domain.addedCount} added
                </p>
                <p className="font-mono-tabular text-[11px] text-secondary mt-2 pt-2 border-t border-hairline">
                  {domain.stage}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="tokens-heading" className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
            <Palette className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <h2 id="tokens-heading">Semantic Visualization State Tokens</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {VIZ_TOKENS.map((token) => (
              <div
                key={token.cssVar}
                className="flex items-center gap-3 rounded-md bg-inset px-3 py-2.5 border border-hairline"
              >
                <span
                  aria-hidden="true"
                  className={[
                    'size-4 shrink-0 rounded-sm',
                    token.isBordered ? 'border border-viz-default-border' : '',
                    token.isDimmed ? 'border border-hairline' : '',
                  ].join(' ')}
                  style={{ backgroundColor: `var(${token.cssVar})` }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-primary truncate">{token.name}</div>
                  <div className="font-mono-tabular text-[10px] text-muted truncate">
                    {token.cssVar}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
