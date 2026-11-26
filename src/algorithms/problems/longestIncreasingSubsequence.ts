import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  InputPreset,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type LisMode = 'dp' | 'binary-search';

export interface LisInput {
  values: readonly number[];
  mode: LisMode;
}

const LIS_CODE = [
  '// Mode A: O(n^2) Dynamic Programming',
  'const LIS_DP = (arr) => {',
  '  const dp = Array(arr.length).fill(1);',
  '  for (let i = 1; i < arr.length; i++)',
  '    for (let j = 0; j < i; j++)',
  '      if (arr[i] > arr[j]) dp[i] = Math.max(dp[i], dp[j] + 1);',
  '  return Math.max(...dp);',
  '};',
  '',
  '// Mode B: O(n log n) Binary Search Patience Tails',
  'const LIS_BinarySearch = (arr) => {',
  '  const tails = [], indices = [], prev = Array(arr.length).fill(-1);',
  '  for (let i = 0; i < arr.length; i++) {',
  '    let low = 0, high = tails.length;',
  '    while (low < high) {',
  '      const mid = Math.floor((low + high) / 2);',
  '      if (tails[mid] < arr[i]) low = mid + 1; else high = mid;',
  '    }',
  '    tails[low] = arr[i]; indices[low] = i;',
  '    if (low > 0) prev[i] = indices[low - 1];',
  '  }',
  '  return tails.length;',
  '};',
].join('\n');

const REPO_ARRAY = [10, 22, 9, 33, 21, 50, 41, 60, 80];

const DEFAULT_INPUT: LisInput = {
  values: REPO_ARRAY,
  mode: 'dp',
};

const LIS_PRESETS: readonly InputPreset<LisInput>[] = [
  {
    id: 'repo-dp',
    label: 'O(n²) DP Mode — Repo Sample',
    description: 'Runs LIS_DP over [10,22,9,33,21,50,41,60,80] yielding length 6.',
    data: { values: REPO_ARRAY, mode: 'dp' },
  },
  {
    id: 'repo-binary',
    label: 'O(n log n) Binary Search — Repo Sample',
    description: 'Runs LIS_BinarySearch maintaining sorted patience tails[] and prevIndices[].',
    data: { values: REPO_ARRAY, mode: 'binary-search' },
  },
  {
    id: 'alternating-peaks',
    label: 'Alternating Peaks (O(n log n))',
    description: 'Highlights how lower elements overwrite earlier patience tails without shrinking length.',
    data: { values: [8, 12, 5, 9, 3, 14, 7, 16, 19], mode: 'binary-search' },
  },
  {
    id: 'strictly-decreasing',
    label: 'Strictly Decreasing (LIS = 1)',
    description: 'Every value falls below all predecessors, keeping max LIS length at 1.',
    data: { values: [60, 50, 42, 31, 22, 14, 7], mode: 'dp' },
  },
];

export function parseLisCustomInput(raw: string): LisInput | null {
  const [arrPart, modePart] = raw.split('|').map((s) => s.trim());
  const values = (arrPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (values.length < 2 || values.length > 16 || values.some((v) => !Number.isFinite(v))) {
    return null;
  }

  const mode: LisMode =
    modePart && modePart.toLowerCase().includes('bin') ? 'binary-search' : 'dp';

  return { values, mode };
}

export function generateLisSteps(
  input: LisInput
): readonly VisualizationStep<ArrayBarPayload>[] {
  const arr = [...input.values];
  const n = arr.length;
  const steps: VisualizationStep<ArrayBarPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'array-bars', values: [] },
        highlights: {},
        activeLines: [2],
        explanation: 'Empty sequence has LIS length 0.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  if (input.mode === 'dp') {
    const dp = Array<number>(n).fill(1);

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...dp],
        auxiliaryLabel: 'DP Method: LIS Lengths dp[0..n-1] (seeded with 1)',
      },
      highlights: {},
      activeLines: [2, 3],
      explanation: `Start LIS_DP on [${arr.join(', ')}]: initialize dp[0..${n - 1}] = 1.`,
      metrics: createMetricSnapshot({ steps: stepId }),
    });

    for (let i = 1; i < n; i++) {
      const ai = arr[i] ?? 0;
      for (let j = 0; j < i; j++) {
        const aj = arr[j] ?? 0;
        comparisons++;
        arrayAccesses += 2;
        const canExtend = ai > aj;
        const candidate = (dp[j] ?? 1) + 1;
        const improved = canExtend && candidate > (dp[i] ?? 1);

        if (improved) {
          dp[i] = candidate;
          swaps++;
        }

        const highlights: Record<number, SemanticVizState> = {
          [j]: canExtend ? 'active' : 'compare',
          [i]: improved ? 'found' : 'pivot',
        };

        steps.push({
          id: stepId++,
          payload: {
            kind: 'array-bars',
            values: [...arr],
            auxiliaryValues: [...dp],
            auxiliaryLabel: 'DP Method: LIS Lengths dp[0..n-1]',
          },
          highlights,
          pointers: [
            { id: 'j', label: `j=${j}`, index: j, tone: canExtend ? 'active' : 'compare' },
            { id: 'i', label: `i=${i}`, index: i, tone: improved ? 'found' : 'pivot' },
          ],
          activeLines: improved ? [4, 5, 6] : [4, 5],
          explanation: improved
            ? `arr[${i}] (${ai}) > arr[${j}] (${aj}): extend dp[${j}] (${dp[j]}) + 1 = ${candidate} → update dp[${i}] = ${candidate}.`
            : canExtend
              ? `arr[${i}] (${ai}) > arr[${j}] (${aj}), but dp[${j}]+1 (${candidate}) <= dp[${i}] (${dp[i]}).`
              : `arr[${i}] (${ai}) <= arr[${j}] (${aj}) — cannot extend subsequence.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: { type: improved ? 'found' : 'compare', valueNorm: i / n },
        });
      }
    }

    const maxLen = Math.max(...dp);
    const lisIndices: number[] = [];
    let needed = maxLen;
    for (let i = n - 1; i >= 0 && needed > 0; i--) {
      if (dp[i] === needed) {
        lisIndices.unshift(i);
        needed--;
      }
    }

    const finalHighlights: Record<number, SemanticVizState> = {};
    for (let i = 0; i < n; i++) finalHighlights[i] = 'eliminated';
    for (const idx of lisIndices) finalHighlights[idx] = 'found';

    const lisValues = lisIndices.map((idx) => arr[idx] ?? 0);
    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...dp],
        auxiliaryLabel: `DP LIS Length = ${maxLen} · Subsequence [${lisValues.join(', ')}]`,
      },
      highlights: finalHighlights,
      activeLines: [7],
      explanation: `LIS_DP complete! Max length = ${maxLen}; reconstructed increasing subsequence: [${lisValues.join(', ')}].`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });

    return steps;
  }

  // Binary Search (Patience Sorting) O(n log n) mode
  const tails: number[] = [];
  const indices = Array<number>(n).fill(-1);
  const prevIndices = Array<number>(n).fill(-1);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: [...arr],
      auxiliaryValues: [],
      auxiliaryLabel: 'Binary Search Tails[] (lowest end value per length)',
    },
    highlights: {},
    activeLines: [11, 12],
    explanation: `Start O(n log n) LIS_BinarySearch over [${arr.join(', ')}] with empty tails[].`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const x = arr[i] ?? 0;
    arrayAccesses++;
    let low = 0;
    let high = tails.length;

    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      comparisons++;
      if ((tails[mid] ?? 0) < x) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }

    const appended = low === tails.length;
    if (appended) {
      tails.push(x);
    } else {
      tails[low] = x;
    }
    indices[low] = i;
    if (low > 0) {
      prevIndices[i] = indices[low - 1] ?? -1;
    }
    swaps++;

    const highlights: Record<number, SemanticVizState> = {
      [i]: appended ? 'found' : 'active',
    };
    const pointers: PointerMarker[] = [
      { id: 'cur', label: `pos=${low}`, index: i, tone: appended ? 'found' : 'active' },
    ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...tails],
        auxiliaryLabel: `Patience Tails[] (sorted lengths 1..${tails.length})`,
      },
      highlights,
      pointers,
      activeLines: [14, 15, 16, 17, 19, 20],
      explanation: appended
        ? `arr[${i}] (${x}) > all tails — extend LIS length to ${tails.length}: push tails[${low}] = ${x}.`
        : `Binary search places arr[${i}] (${x}) at lower_bound index ${low}: replace tails[${low}] = ${x} for tighter future extensions.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: appended ? 'found' : 'swap', valueNorm: i / n },
    });
  }

  const lisIndices: number[] = [];
  let cursor = indices[tails.length - 1] ?? -1;
  while (cursor !== -1) {
    lisIndices.unshift(cursor);
    cursor = prevIndices[cursor] ?? -1;
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let i = 0; i < n; i++) finalHighlights[i] = 'eliminated';
  for (const idx of lisIndices) finalHighlights[idx] = 'found';

  const lisValues = lisIndices.map((idx) => arr[idx] ?? 0);
  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: [...arr],
      auxiliaryValues: [...tails],
      auxiliaryLabel: `Binary Search LIS Length = ${tails.length} · Subsequence [${lisValues.join(', ')}]`,
    },
    highlights: finalHighlights,
    activeLines: [22],
    explanation: `LIS_BinarySearch complete in O(n log n)! Length = ${tails.length}; traced subsequence: [${lisValues.join(', ')}].`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const longestIncreasingSubsequenceDefinition: AlgorithmDefinition<
  LisInput,
  ArrayBarPayload
> = {
  id: 'P14',
  slug: 'longest-increasing-subsequence',
  name: 'Longest Increasing Subsequence',
  category: 'dynamic-programming',
  subcategory: 'Dynamic Programming',
  source: 'repo',
  repoPath: 'Problems/Longest-Increasing-Subsequence.js',
  stageType: 'array-bars',
  summary:
    'Dual-mode visualizer for O(n²) DP tabulation and O(n log n) Binary-Search patience tails.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log n)',
    timeWorst: 'O(n²)',
    space: 'O(n)',
  },
  code: LIS_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: LIS_PRESETS,
  parseCustomInput: parseLisCustomInput,
  createRandomInput: (): LisInput => ({
    values: Array.from({ length: 9 }, () => Math.floor(Math.random() * 84) + 8),
    mode: Math.random() < 0.5 ? 'dp' : 'binary-search',
  }),
  interactiveOps: [
    {
      id: 'mode-dp',
      label: 'Mode: DP O(n²)',
      variant: 'outline',
      apply: (current) => ({ ...current, mode: 'dp' }),
    },
    {
      id: 'mode-binary',
      label: 'Mode: Binary Search O(n log n)',
      variant: 'primary',
      apply: (current) => ({ ...current, mode: 'binary-search' }),
    },
  ],
  generateSteps: generateLisSteps,
};
