import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  IntervalItem,
  IntervalTimelinePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface Activity {
  label: string;
  start: number;
  end: number;
}

export interface ActivitySelectorInput {
  activities: readonly Activity[];
}

const ACTIVITY_CODE = [
  'const greedyActivitySelector = (activities) => {',
  '  activities.sort((a, b) => a.end - b.end);',
  '  const selected = [];',
  '  let lastEndTime = 0;',
  '',
  '  for (const activity of activities) {',
  '    if (activity.start >= lastEndTime) {',
  '      selected.push(activity);',
  '      lastEndTime = activity.end;',
  '    }',
  '  }',
  '  return selected;',
  '};',
].join('\n');

const REPO_ACTIVITIES: readonly Activity[] = [
  { label: 'A1', start: 9, end: 12 },
  { label: 'A2', start: 2, end: 7 },
  { label: 'A3', start: 8, end: 11 },
  { label: 'A4', start: 3, end: 6 },
  { label: 'A5', start: 7, end: 10 },
  { label: 'A6', start: 0, end: 2 },
  { label: 'A7', start: 4, end: 5 },
  { label: 'A8', start: 1, end: 4 },
  { label: 'A9', start: 1, end: 3 },
];

const DEFAULT_INPUT: ActivitySelectorInput = {
  activities: REPO_ACTIVITIES,
};

const ACTIVITY_PRESETS: readonly InputPreset<ActivitySelectorInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (9 Activities)',
    description: 'Exact unsorted intervals from Problems/Greedy-Activity-Selector.js.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'longest-trap',
    label: 'Greedy Earliest-Finish vs Longest',
    description:
      'Wide interval [0..10] blocks 4 non-overlapping shorter jobs [0..2], [3..5], [6..8], [9..11].',
    data: {
      activities: [
        { label: 'SpanAll', start: 0, end: 10 },
        { label: 'Job1', start: 0, end: 2 },
        { label: 'Job2', start: 3, end: 5 },
        { label: 'Job3', start: 6, end: 8 },
        { label: 'Job4', start: 9, end: 11 },
      ],
    },
  },
  {
    id: 'staircase',
    label: 'Tight Staircase (Back-to-Back)',
    description: 'Every finish touches the next start cleanly (`start === lastEndTime`).',
    data: {
      activities: [
        { label: 'T3', start: 5, end: 8 },
        { label: 'T1', start: 0, end: 2 },
        { label: 'T4', start: 8, end: 12 },
        { label: 'T2', start: 2, end: 5 },
        { label: 'Overlap', start: 1, end: 6 },
      ],
    },
  },
  {
    id: 'all-conflict',
    label: 'Concurrent Peak (Select 1)',
    description: 'All intervals overlap around midpoint 4, allowing only the earliest finisher.',
    data: {
      activities: [
        { label: 'M1', start: 2, end: 8 },
        { label: 'M2', start: 1, end: 6 },
        { label: 'M3', start: 3, end: 5 },
        { label: 'M4', start: 0, end: 7 },
      ],
    },
  },
];

export function parseActivityCustomInput(raw: string): ActivitySelectorInput | null {
  const tokens = raw
    .split(/[;\n,]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length < 2 || tokens.length > 12) return null;

  const activities: Activity[] = [];
  tokens.forEach((token, idx) => {
    const match = /^(?:([^:=\s]+)\s*[:=]\s*)?(\d+)\s*[-–..]+\s*(\d+)$/.exec(token);
    if (!match) return;
    const start = Number(match[2]);
    const end = Number(match[3]);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      activities.push({ label: match[1] ?? `A${idx + 1}`, start, end });
    }
  });

  if (activities.length < 2) return null;
  return { activities };
}

export function generateGreedyActivitySteps(
  input: ActivitySelectorInput
): readonly VisualizationStep<IntervalTimelinePayload>[] {
  const rawList = input.activities.slice(0, 12);
  const steps: VisualizationStep<IntervalTimelinePayload>[] = [];

  let comparisons = 0;
  let stepId = 0;

  const toItems = (
    list: readonly Activity[],
    states: Record<string, SemanticVizState>
  ): IntervalItem[] =>
    list.map((act) => ({
      id: act.label,
      label: act.label,
      start: act.start,
      end: act.end,
      state: states[act.label] ?? 'default',
    }));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'interval-timeline',
      intervals: toItems(rawList, {}),
    },
    highlights: {},
    activeLines: [1],
    explanation: `Start Greedy Activity Selector with ${rawList.length} unsorted intervals.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const sorted = [...rawList].sort((a, b) => a.end - b.end);
  comparisons += Math.max(1, Math.round(sorted.length * Math.log2(sorted.length)));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'interval-timeline',
      intervals: toItems(
        sorted,
        Object.fromEntries(sorted.map((a) => [a.label, 'active' as const]))
      ),
      sweepTime: 0,
    },
    highlights: {},
    activeLines: [2, 3, 4],
    explanation: `Sort ascending by finish time (.end) and initialize lastEndTime = 0 sweep line.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'swap', valueNorm: 0.3 },
  });

  let lastEndTime = 0;
  const acceptedLabels = new Set<string>();
  const rejectedLabels = new Set<string>();
  const selectedNames: string[] = [];

  for (const act of sorted) {
    comparisons++;
    const compatible = act.start >= lastEndTime;

    const states: Record<string, SemanticVizState> = {};
    for (const label of acceptedLabels) states[label] = 'found';
    for (const label of rejectedLabels) states[label] = 'eliminated';
    states[act.label] = 'compare';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'interval-timeline',
        intervals: toItems(sorted, states),
        sweepTime: lastEndTime,
      },
      highlights: states,
      activeLines: [6, 7],
      explanation: `Inspect ${act.label} [${act.start}..${act.end}] against sweep lastEndTime = ${lastEndTime}.`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: 0.45 },
    });

    if (compatible) {
      acceptedLabels.add(act.label);
      selectedNames.push(act.label);
      lastEndTime = act.end;
      const accStates: Record<string, SemanticVizState> = { ...states, [act.label]: 'found' };

      steps.push({
        id: stepId++,
        payload: {
          kind: 'interval-timeline',
          intervals: toItems(sorted, accStates),
          sweepTime: lastEndTime,
        },
        highlights: accStates,
        activeLines: [8, 9],
        explanation: `${act.start} >= ${lastEndTime === act.end ? 'prevEnd' : lastEndTime} — ACCEPT ${act.label} and advance lastEndTime = ${lastEndTime}!`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: selectedNames.length / sorted.length },
      });
    } else {
      rejectedLabels.add(act.label);
      const rejStates: Record<string, SemanticVizState> = { ...states, [act.label]: 'swap' };

      steps.push({
        id: stepId++,
        payload: {
          kind: 'interval-timeline',
          intervals: toItems(sorted, rejStates),
          sweepTime: lastEndTime,
        },
        highlights: rejStates,
        activeLines: [7],
        explanation: `Conflict: ${act.label} starts at ${act.start} < lastEndTime (${lastEndTime}) — skip interval.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });
    }
  }

  const finalStates: Record<string, SemanticVizState> = {};
  for (const a of sorted) {
    finalStates[a.label] = acceptedLabels.has(a.label) ? 'found' : 'eliminated';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'interval-timeline',
      intervals: toItems(sorted, finalStates),
      sweepTime: lastEndTime,
    },
    highlights: finalStates,
    activeLines: [12],
    explanation: `Greedy Activity Selector complete! Maximum compatible subset (${selectedNames.length}): [${selectedNames.join(', ')}].`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const greedyActivitySelectorDefinition: AlgorithmDefinition<
  ActivitySelectorInput,
  IntervalTimelinePayload
> = {
  id: 'P17',
  slug: 'greedy-activity-selector',
  name: 'Greedy Activity Selector',
  category: 'greedy',
  subcategory: 'Greedy & Bandits',
  source: 'repo',
  repoPath: 'Problems/Greedy-Activity-Selector.js',
  stageType: 'interval-timeline',
  summary:
    'Sorts activities by earliest finish time and selects the maximum non-overlapping interval set.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log n)',
    timeWorst: 'O(n log n)',
    space: 'O(n)',
  },
  code: ACTIVITY_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: ACTIVITY_PRESETS,
  parseCustomInput: parseActivityCustomInput,
  createRandomInput: (): ActivitySelectorInput => ({
    activities: Array.from({ length: 7 }, (_, idx) => {
      const start = Math.floor(Math.random() * 10);
      const end = start + Math.floor(Math.random() * 5) + 1;
      return { label: `J${idx + 1}`, start, end };
    }),
  }),
  generateSteps: generateGreedyActivitySteps,
};
