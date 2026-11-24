import { useState } from 'react';
import { Layers, Palette, Play, SlidersHorizontal, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { getPlaybackStepTransition, getStepIntervalMs } from '@/lib/motion';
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
  { name: 'Default', cssVar: '--viz-default', isBordered: true },
  { name: 'Active', cssVar: '--viz-active' },
  { name: 'Compare', cssVar: '--viz-compare' },
  { name: 'Swap', cssVar: '--viz-swap' },
  { name: 'Pivot', cssVar: '--viz-pivot' },
  { name: 'Found', cssVar: '--viz-found' },
  { name: 'Sorted', cssVar: '--viz-sorted' },
  { name: 'Eliminated', cssVar: '--viz-eliminated', isDimmed: true },
];

const PREVIEW_BARS = [0.35, 0.72, 0.48, 0.92, 0.61, 0.84];

export function App() {
  const { theme, themeLabel } = useTheme();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [speed, setSpeed] = useState(1);
  const [pulsePhase, setPulsePhase] = useState(false);
  const [presetMode, setPresetMode] = useState('random');
  const [sampleInput, setSampleInput] = useState('12, 24, 34, 23, 55, 7');

  const totalRepo = DOMAINS.reduce((sum, domain) => sum + domain.repoCount, 0);
  const totalAdded = DOMAINS.reduce((sum, domain) => sum + domain.addedCount, 0);
  const stepTransition = getPlaybackStepTransition(speed, prefersReducedMotion);

  const handleTestStep = () => {
    setPulsePhase((prev) => !prev);
    toast.success('Step transition triggered', {
      description: `Speed ${speed.toFixed(2)}x · Step interval ${getStepIntervalMs(speed)}ms`,
    });
  };

  return (
    <main className="min-h-screen bg-canvas studio-dot-grid text-primary flex items-center justify-center px-5 py-10 transition-colors duration-200 ease-out">
      <section className="studio-card w-full max-w-4xl p-6 sm:p-8 space-y-7">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-pill bg-elevated px-3 py-1 border border-hairline">
              <Sparkles className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span className="font-mono-tabular text-[11px] font-medium tracking-wider uppercase text-accent">
                Step 03 · Studio Primitives &amp; Motion Presets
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

        <section aria-labelledby="workbench-heading" className="rounded-md bg-elevated border border-hairline p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <h2 id="workbench-heading" className="text-sm font-semibold text-primary">
                Studio Primitives &amp; Motion Workbench
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="found">O(n log n)</Badge>
              <Badge variant="compare">O(n²)</Badge>
              <Badge variant="mono">{getStepIntervalMs(speed)}ms / step</Badge>
            </div>
          </div>

          <Tabs defaultValue="controls">
            <TabsList>
              <TabsTrigger value="controls">Controls &amp; Springs</TabsTrigger>
              <TabsTrigger value="inputs">Inputs &amp; Overlays</TabsTrigger>
            </TabsList>

            <TabsContent value="controls" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div className="space-y-2 rounded-md bg-surface p-3.5 border border-hairline">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-secondary font-medium">Playback Speed Multiplier</span>
                    <span className="font-mono-tabular text-primary font-semibold">{speed.toFixed(2)}x</span>
                  </div>
                  <Slider
                    aria-label="Playback speed multiplier"
                    min={0.25}
                    max={4}
                    step={0.25}
                    value={[speed]}
                    onValueChange={(values) => {
                      const next = values[0];
                      if (typeof next === 'number') setSpeed(next);
                    }}
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="primary" size="sm" onClick={handleTestStep}>
                          <Play className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                          Trigger Spring Step
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent shortcut="Space">Preview GPU scaleY step &amp; toast</TooltipContent>
                    </Tooltip>
                    <span className="font-mono-tabular text-[11px] text-muted">
                      {prefersReducedMotion ? 'Reduced Motion' : 'GPU Spring'}
                    </span>
                  </div>
                </div>

                <div className="h-24 rounded-md bg-inset border border-hairline px-4 flex items-end gap-2 pb-3">
                  {PREVIEW_BARS.map((ratio, idx) => {
                    const activeRatio = pulsePhase ? PREVIEW_BARS[(idx + 2) % PREVIEW_BARS.length] ?? ratio : ratio;
                    const tone =
                      idx === 1 ? 'var(--viz-compare)' : idx === 3 ? 'var(--viz-active)' : 'var(--viz-sorted)';
                    return (
                      <motion.div
                        key={idx}
                        initial={false}
                        animate={{ scaleY: activeRatio }}
                        transition={stepTransition}
                        style={{
                          transformOrigin: 'bottom',
                          backgroundColor: tone,
                        }}
                        className="flex-1 h-16 rounded-t-sm will-change-transform"
                      />
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="inputs" className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select value={presetMode} onValueChange={setPresetMode}>
                  <SelectTrigger aria-label="Preset distribution">
                    <SelectValue placeholder="Choose preset" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="random">Random Uniform</SelectItem>
                    <SelectItem value="nearly-sorted">Nearly Sorted</SelectItem>
                    <SelectItem value="reversed">Reverse Sorted</SelectItem>
                  </SelectContent>
                </Select>

                <Input
                  mono
                  aria-label="Sample input values"
                  value={sampleInput}
                  onChange={(e) => setSampleInput(e.target.value)}
                  className="sm:col-span-2"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="elevated" size="sm">Open Dialog Preview</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Command &amp; Keyboard Shortcuts</DialogTitle>
                      <DialogDescription>
                        Accessible Radix Dialog primitive styled with DESIGN.md surfaces and hairline borders.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge variant="mono">Space · Play/Pause</Badge>
                      <Badge variant="mono">← / → · Step</Badge>
                      <Badge variant="mono">Cmd+K · Search</Badge>
                    </div>
                  </DialogContent>
                </Dialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">Open Drawer Sheet</Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader>
                      <SheetTitle>Custom Input Drawer</SheetTitle>
                      <SheetDescription>
                        Slide-over sheet primitive ready for Step 08 Input Workbench &amp; mobile navigation.
                      </SheetDescription>
                    </SheetHeader>
                    <div className="rounded-md bg-inset p-3 border border-hairline font-mono-tabular text-xs text-secondary">
                      Preset: {presetMode} · Values: [{sampleInput}]
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </TabsContent>
          </Tabs>
        </section>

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
