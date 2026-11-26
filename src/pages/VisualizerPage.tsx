import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Code2, FileCode2, Layers } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ALGORITHM_REGISTRY, getAlgorithmBySlug } from '@/algorithms/registry';
import { CodeInspector } from '@/components/studio/CodeInspector';
import { InputWorkbench } from '@/components/studio/InputWorkbench';
import { OperationConsole } from '@/components/studio/OperationConsole';
import { PlaybackDock } from '@/components/studio/PlaybackDock';
import { TelemetryTicker } from '@/components/studio/TelemetryTicker';
import { ArrayBarStage } from '@/components/visualizers/ArrayBarStage';
import { BanditStage } from '@/components/visualizers/BanditStage';
import { CallStackPanel } from '@/components/visualizers/CallStackPanel';
import { ChessboardStage } from '@/components/visualizers/ChessboardStage';
import { GeometryPlaneStage } from '@/components/visualizers/GeometryPlaneStage';
import { GraphTreeCanvas } from '@/components/visualizers/GraphTreeCanvas';
import { HashBucketStage } from '@/components/visualizers/HashBucketStage';
import { IntervalTimelineStage } from '@/components/visualizers/IntervalTimelineStage';
import { LinearStructureStage } from '@/components/visualizers/LinearStructureStage';
import { MatrixGridStage } from '@/components/visualizers/MatrixGridStage';
import { MemoryCellStage } from '@/components/visualizers/MemoryCellStage';
import { PathfindingGridStage } from '@/components/visualizers/PathfindingGridStage';
import { StringPatternStage } from '@/components/visualizers/StringPatternStage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSoundSynth } from '@/engine/soundSynth';
import { usePlayback } from '@/engine/usePlayback';
import { cn } from '@/lib/utils';
import type { SemanticVizState } from '@/types/visualization';

const STATE_COLOR_CLASSES: Record<SemanticVizState, string> = {
  default: 'bg-viz-default border-viz-default-border text-primary',
  active: 'bg-viz-active/20 border-viz-active text-primary',
  compare: 'bg-viz-compare/20 border-viz-compare text-primary',
  swap: 'bg-viz-swap/20 border-viz-swap text-primary',
  pivot: 'bg-viz-pivot/20 border-viz-pivot text-primary',
  found: 'bg-viz-found/20 border-viz-found text-primary',
  sorted: 'bg-viz-sorted/20 border-viz-sorted text-primary',
  eliminated: 'bg-viz-eliminated border-hairline text-muted opacity-40',
};

export function VisualizerPage() {
  const { slug } = useParams<{ slug: string }>();

  const algorithmIndex = useMemo(() => {
    if (!slug) return -1;
    return ALGORITHM_REGISTRY.findIndex((item) => item.slug === slug);
  }, [slug]);

  const algorithm = slug ? getAlgorithmBySlug(slug) : undefined;

  if (!algorithm) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <div className="studio-card p-8 text-center space-y-4">
          <h1 className="text-xl font-semibold text-primary">Visualizer Not Found</h1>
          <p className="text-sm text-secondary">
            No algorithm matches slug <code className="font-mono-tabular">{slug}</code>.
          </p>
          <Button asChild variant="primary">
            <Link to="/">Return to AlgoStudio Hub</Link>
          </Button>
        </div>
      </div>
    );
  }

  const prevAlgo = algorithmIndex > 0 ? ALGORITHM_REGISTRY[algorithmIndex - 1] : undefined;
  const nextAlgo =
    algorithmIndex >= 0 && algorithmIndex < ALGORITHM_REGISTRY.length - 1
      ? ALGORITHM_REGISTRY[algorithmIndex + 1]
      : undefined;

  return (
    <VisualizerWorkspace
      key={algorithm.slug}
      algorithm={algorithm}
      prevAlgo={prevAlgo}
      nextAlgo={nextAlgo}
    />
  );
}

interface VisualizerWorkspaceProps {
  algorithm: NonNullable<ReturnType<typeof getAlgorithmBySlug>>;
  prevAlgo: ReturnType<typeof getAlgorithmBySlug>;
  nextAlgo: ReturnType<typeof getAlgorithmBySlug>;
}

function VisualizerWorkspace({ algorithm, prevAlgo, nextAlgo }: VisualizerWorkspaceProps) {
  const { soundEnabled, toggleSound, playStepSound } = useSoundSynth();
  const [mobilePanel, setMobilePanel] = useState<'stage' | 'code'>('stage');
  const [infoExpanded, setInfoExpanded] = useState(false);

  const playback = usePlayback({
    algorithm,
    onStepChange: (step) => {
      if (step.soundEvent) {
        playStepSound(step.soundEvent);
      }
    },
  });

  const previousStep =
    playback.currentIndex > 0 ? playback.steps[playback.currentIndex - 1] : undefined;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 sm:px-6 pt-3 sm:pt-6 pb-32 sm:pb-36 space-y-3 sm:space-y-5">
      <header className="studio-card p-3.5 sm:p-5 space-y-3 sm:space-y-4">
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="accent">{algorithm.id}</Badge>
              <Badge
                variant={algorithm.source === 'repo' ? 'found' : 'active'}
                className="hidden sm:inline-flex"
              >
                {algorithm.source === 'repo' ? 'algorithms-with-js' : 'Curriculum Addition'}
              </Badge>
              {algorithm.paradigm ? <Badge variant="pivot">{algorithm.paradigm}</Badge> : null}
              <Badge variant="mono" className="hidden sm:inline-flex">
                {algorithm.stageType}
              </Badge>
              {algorithm.repoPath ? (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-pill bg-inset px-2.5 py-0.5 border border-hairline font-mono-tabular text-[11px] text-secondary">
                  <FileCode2 className="size-3 text-muted" strokeWidth={1.75} aria-hidden="true" />
                  {algorithm.repoPath}
                </span>
              ) : null}
            </div>

            <h1 className="text-[clamp(1.125rem,0.95rem+1vw,1.5rem)] font-bold tracking-[-0.025em] text-primary leading-snug">
              {algorithm.name}
            </h1>
            <p className="hidden sm:block text-sm text-secondary max-w-3xl leading-relaxed">
              {algorithm.summary}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {prevAlgo ? (
              <Button asChild variant="outline" size="sm" className="touch-target px-2 sm:px-2.5">
                <Link to={`/visualize/${prevAlgo.slug}`} title={prevAlgo.name}>
                  <ArrowLeft className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-mono-tabular">{prevAlgo.id}</span>
                </Link>
              </Button>
            ) : null}
            {nextAlgo ? (
              <Button asChild variant="outline" size="sm" className="touch-target px-2 sm:px-2.5">
                <Link to={`/visualize/${nextAlgo.slug}`} title={nextAlgo.name}>
                  <span className="font-mono-tabular">{nextAlgo.id}</span>
                  <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Mobile collapsible info & Big-O disclosure */}
        <div className="sm:hidden border-t border-hairline pt-2">
          <button
            type="button"
            onClick={() => setInfoExpanded((prev) => !prev)}
            aria-expanded={infoExpanded}
            className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-secondary py-1 cursor-pointer"
          >
            <span className="truncate font-mono-tabular">
              Avg {algorithm.complexity.timeAverage} · Space {algorithm.complexity.space}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-accent shrink-0">
              {infoExpanded ? 'Hide info' : 'Details'}
              <ChevronDown
                className={cn(
                  'size-3.5 transition-transform duration-150',
                  infoExpanded ? 'rotate-180' : ''
                )}
                aria-hidden="true"
              />
            </span>
          </button>
          {infoExpanded ? (
            <div className="space-y-2.5 pt-2">
              <p className="text-xs text-secondary leading-relaxed">{algorithm.summary}</p>
              {algorithm.repoPath ? (
                <div className="inline-flex items-center gap-1 rounded-sm bg-inset px-2 py-1 border border-hairline font-mono-tabular text-[11px] text-muted">
                  <FileCode2 className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{algorithm.repoPath}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            'grid-cols-2 sm:grid-cols-4 gap-2 pt-2 sm:pt-3 border-t border-hairline',
            infoExpanded ? 'grid' : 'hidden sm:grid'
          )}
        >
          <div className="rounded-sm bg-inset px-3 py-2 border border-hairline">
            <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">Best Time</div>
            <div className="font-mono-tabular text-xs font-semibold text-viz-found mt-0.5">
              {algorithm.complexity.timeBest}
            </div>
          </div>
          <div className="rounded-sm bg-inset px-3 py-2 border border-hairline">
            <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">Average Time</div>
            <div className="font-mono-tabular text-xs font-semibold text-primary mt-0.5">
              {algorithm.complexity.timeAverage}
            </div>
          </div>
          <div className="rounded-sm bg-inset px-3 py-2 border border-hairline">
            <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">Worst Time</div>
            <div className="font-mono-tabular text-xs font-semibold text-viz-compare mt-0.5">
              {algorithm.complexity.timeWorst}
            </div>
          </div>
          <div className="rounded-sm bg-inset px-3 py-2 border border-hairline">
            <div className="text-[10px] uppercase tracking-wider text-muted font-semibold">Space</div>
            <div className="font-mono-tabular text-xs font-semibold text-viz-active mt-0.5">
              {algorithm.complexity.space}
            </div>
          </div>
        </div>
      </header>

      <InputWorkbench
        algorithmName={algorithm.name}
        presets={algorithm.presets}
        activePresetId={playback.activePresetId}
        onSelectPreset={playback.selectPreset}
        onRandomize={playback.randomizeInput}
        onApplyCustomInput={playback.applyCustomInput}
        customInputError={playback.customInputError}
        hasRandomGenerator={Boolean(algorithm.createRandomInput)}
        hasCustomParser={Boolean(algorithm.parseCustomInput)}
      />

      {algorithm.interactiveOps && algorithm.interactiveOps.length > 0 ? (
        <OperationConsole
          ops={algorithm.interactiveOps}
          currentInput={playback.input}
          onExecute={(nextInput) => playback.applyLiveInput(nextInput, { jumpToEnd: true })}
        />
      ) : null}

      <TelemetryTicker
        metrics={playback.currentStep.metrics}
        previousMetrics={previousStep?.metrics}
        stepIndex={playback.currentIndex}
        totalSteps={playback.totalSteps}
        status={playback.status}
      />

      {/* Mobile Stage / Source Code Tab Switcher (< 768px) */}
      <div
        role="tablist"
        aria-label="Workspace panel switcher"
        className="md:hidden grid grid-cols-2 gap-1 rounded-md bg-inset p-1 border border-hairline"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePanel === 'stage'}
          onClick={() => setMobilePanel('stage')}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-semibold transition-colors cursor-pointer min-h-9',
            mobilePanel === 'stage'
              ? 'bg-surface text-primary shadow-xs border border-strong'
              : 'text-muted hover:text-primary border border-transparent'
          )}
        >
          <Layers className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
          <span>Visual Stage</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mobilePanel === 'code'}
          onClick={() => setMobilePanel('code')}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-semibold transition-colors cursor-pointer min-h-9',
            mobilePanel === 'code'
              ? 'bg-surface text-primary shadow-xs border border-strong'
              : 'text-muted hover:text-primary border border-transparent'
          )}
        >
          <Code2 className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
          <span>Source Code</span>
          {playback.currentStep.activeLines[0] !== undefined ? (
            <span className="font-mono-tabular text-[10px] rounded-xs bg-accent/15 text-accent px-1.5 py-0.25">
              L{playback.currentStep.activeLines[0]}
            </span>
          ) : null}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
        <section
          aria-label="Visualization stage"
          className={cn(
            '@container/stage xl:col-span-7 studio-card p-3.5 sm:p-5 space-y-3 sm:space-y-4 min-h-[280px] sm:min-h-[380px] flex flex-col justify-between',
            mobilePanel !== 'stage' ? 'hidden md:flex' : 'flex'
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2.5 sm:pb-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
              <Layers className="size-3.5 text-accent" strokeWidth={1.75} aria-hidden="true" />
              <span>Stage Canvas · {algorithm.stageType}</span>
            </div>
            <Badge variant="mono">Frame #{playback.currentStep.id}</Badge>
          </div>

          <StageRendererSwitch step={playback.currentStep} playbackSpeed={playback.speed} />

          {/* Inline Live Step Narration for phones & tablets (< 1280px) */}
          <div className="xl:hidden rounded-md bg-inset border border-hairline px-3 py-2.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-accent">
                Step {playback.currentIndex + 1} / {playback.totalSteps}
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {playback.currentStep.activeLines.map((line) => (
                  <Badge key={line} variant="accent" className="text-[10px] px-1.5 py-0">
                    L{line}
                  </Badge>
                ))}
              </div>
            </div>
            <p className="text-xs sm:text-sm text-primary leading-relaxed">
              {playback.currentStep.explanation}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2.5 sm:pt-3 border-t border-hairline text-[11px] text-muted">
            <span className="font-medium">Semantic Legend:</span>
            {(['default', 'active', 'compare', 'swap', 'pivot', 'found', 'sorted'] as const).map(
              (stateKey) => (
                <span key={stateKey} className="inline-flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={cn('size-2.5 rounded-xs border', STATE_COLOR_CLASSES[stateKey])}
                  />
                  <span className="capitalize">{stateKey}</span>
                </span>
              )
            )}
          </div>
        </section>

        <div
          className={cn(
            'xl:col-span-5',
            mobilePanel !== 'code' ? 'hidden md:block' : 'block'
          )}
        >
          <CodeInspector
            code={algorithm.code}
            activeLines={playback.currentStep.activeLines}
            explanation={playback.currentStep.explanation}
            stepIndex={playback.currentIndex}
            totalSteps={playback.totalSteps}
            pointers={playback.currentStep.pointers}
            repoPath={algorithm.repoPath}
            algorithmName={algorithm.name}
          />
        </div>
      </div>

      <PlaybackDock
        playback={playback}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
      />
    </div>
  );
}

function StageRendererSwitch({
  step,
  playbackSpeed,
}: {
  step: ReturnType<typeof usePlayback>['currentStep'];
  playbackSpeed: number;
}) {
  const { payload, highlights, pointers } = step;

  if (payload.kind === 'array-bars') {
    return (
      <ArrayBarStage
        payload={payload}
        highlights={highlights}
        pointers={pointers}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'memory-cells') {
    return (
      <MemoryCellStage
        payload={payload}
        highlights={highlights}
        pointers={pointers}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'graph-tree') {
    return (
      <GraphTreeCanvas
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'matrix-grid') {
    return (
      <MatrixGridStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'call-stack') {
    return <CallStackPanel payload={payload} playbackSpeed={playbackSpeed} />;
  }

  if (payload.kind === 'pathfinding-grid') {
    return (
      <PathfindingGridStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'string-pattern') {
    return (
      <StringPatternStage
        payload={payload}
        highlights={highlights}
        pointers={pointers}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'linear-structure') {
    return (
      <LinearStructureStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'hash-bucket') {
    return (
      <HashBucketStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'interval-timeline') {
    return (
      <IntervalTimelineStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'bandit') {
    return (
      <BanditStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'geometry-plane') {
    return (
      <GeometryPlaneStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  if (payload.kind === 'chessboard') {
    return (
      <ChessboardStage
        payload={payload}
        highlights={highlights}
        playbackSpeed={playbackSpeed}
      />
    );
  }

  return (
    <pre className="max-h-64 overflow-auto rounded-md bg-inset border border-hairline p-4 font-mono-tabular text-xs text-primary">
      {JSON.stringify({ payload, highlights, pointers }, null, 2)}
    </pre>
  );
}
