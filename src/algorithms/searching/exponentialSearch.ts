import { createMetricSnapshot } from '@/algorithms/registry';
import { parseSortedArraySearchInput } from '@/algorithms/searching/binarySearch';
import type { ArraySearchInput } from '@/algorithms/searching/linearSearch';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const EXPONENTIAL_SEARCH_CODE = [
  'const exponentialSearch = (arr, target) => {',
  '  const n = arr.length;',
  '  if (arr[0] === target) return 0;',
  '',
  '  let i = 1;',
  '  while (i < n && arr[i] <= target) {',
  '    i *= 2;',
  '  }',
  '',
  '  let low = Math.floor(i / 2);',
  '  let high = Math.min(i, n - 1);',
  '  while (low <= high) {',
  '    const mid = Math.floor(low + (high - low) / 2);',
  '    if (arr[mid] === target) return mid;',
  '    if (arr[mid] < target) low = mid + 1;',
  '    else high = mid - 1;',
  '  }',
  '  return -1;',
  '};',
].join('\n');

const DEFAULT_INPUT: ArraySearchInput = {
  values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21],
  target: 13,
};

function buildWindowHighlights(
  length: number,
  left: number,
  right: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    if (idx < left || idx > right) {
      highlights[idx] = 'eliminated';
    }
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateExponentialSearchSteps(
  input: ArraySearchInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const wasSorted = input.values.every(
    (val, idx, arr) => idx === 0 || (arr[idx - 1] ?? val) <= val
  );
  const values = wasSorted ? [...input.values] : [...input.values].sort((a, b) => a - b);
  const target = input.target;
  const n = values.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: {
          kind: 'memory-cells',
          cells: [],
          target,
          annotations: { result: -1 },
        },
        highlights: {},
        activeLines: [18],
        explanation: `Array is empty; target ${target} cannot be found (return -1).`,
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;
  const boundHops: string[] = [];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      windowRange: [0, n - 1],
      annotations: { phase: 'init', i: 0 },
    },
    highlights: buildWindowHighlights(n, 0, n - 1, { 0: 'active' }),
    pointers: [{ id: 'i', label: 'arr[0]', index: 0, tone: 'active' }],
    activeLines: [1, 2, 3],
    explanation: wasSorted
      ? `Start Exponential Search for target = ${target}: first test index 0.`
      : `Sorted input ascending, then test index 0 for target = ${target}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  // Step 1: Test index 0
  comparisons++;
  arrayAccesses++;
  const firstVal = values[0];
  if (firstVal === target) {
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [0, 0],
        annotations: { foundAt: 0, phase: 'match-zero' },
      },
      highlights: buildWindowHighlights(n, 0, 0, { 0: 'found' }),
      pointers: [{ id: 'found', label: 'found', index: 0, tone: 'found' }],
      activeLines: [3],
      explanation: `arr[0] (${firstVal}) === target (${target}) — return 0 immediately in O(1)!`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      windowRange: [1, n - 1],
      annotations: { phase: 'bound-doubling', i: 1 },
    },
    highlights: buildWindowHighlights(n, 1, n - 1),
    pointers: n > 1 ? [{ id: 'i', label: 'i', index: 1, tone: 'pivot' }] : undefined,
    activeLines: [5],
    explanation: `arr[0] (${firstVal}) !== ${target}; begin doubling bound index i = 1, 2, 4, 8…`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'compare', valueNorm: 0 },
  });

  // Step 2: Exponential bound doubling
  let i = 1;
  while (i < n) {
    const val = values[i];
    if (val === undefined) {
      break;
    }

    comparisons++;
    arrayAccesses++;
    boundHops.push(`i=${i}(${val})`);
    const norm = n > 1 ? i / (n - 1) : 0.5;
    const prevBound = Math.floor(i / 2);

    if (val <= target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prevBound, n - 1],
          secondaryCells: [...boundHops],
          secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)',
          annotations: { i, nextI: i * 2, phase: 'doubling' },
        },
        highlights: buildWindowHighlights(n, prevBound, n - 1, { [i]: 'compare' }),
        pointers: [{ id: 'i', label: `i=${i}`, index: i, tone: 'compare' }],
        activeLines: [6, 7],
        explanation: `arr[${i}] (${val}) <= target (${target}) — double i from ${i} to ${i * 2}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });
      i *= 2;
    } else {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prevBound, i],
          secondaryCells: [...boundHops],
          secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)',
          annotations: { i, bracket: `[${prevBound}..${i}]`, phase: 'bracketed' },
        },
        highlights: buildWindowHighlights(n, prevBound, i, { [i]: 'pivot' }),
        pointers: [
          { id: 'prev', label: `i/2=${prevBound}`, index: prevBound, tone: 'active' },
          { id: 'i', label: `i=${i}`, index: i, tone: 'pivot' },
        ],
        activeLines: [6],
        explanation: `arr[${i}] (${val}) > target (${target}) — target bracketed inside [${prevBound}..${i}].`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });
      break;
    }
  }

  // Step 3: Bounded Binary Search over [Math.floor(i / 2) .. Math.min(i, n - 1)]
  let low = Math.floor(i / 2);
  let high = Math.min(i, n - 1);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      windowRange: [low, high],
      ...(boundHops.length > 0
        ? { secondaryCells: [...boundHops], secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)' }
        : {}),
      annotations: { low, high, phase: 'binary-init' },
    },
    highlights: buildWindowHighlights(n, low, high),
    pointers: [
      { id: 'low', label: 'low', index: low, tone: 'active' },
      { id: 'high', label: 'high', index: high, tone: 'active' },
    ],
    activeLines: [10, 11],
    explanation: `Run bounded Binary Search on [${low}..${high}] (low = floor(${i} / 2), high = min(${i}, ${n - 1})).`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
  });

  while (low <= high) {
    const mid = Math.floor(low + (high - low) / 2);
    const midVal = values[mid];
    if (midVal === undefined) {
      break;
    }

    comparisons++;
    arrayAccesses++;
    const norm = n > 1 ? mid / (n - 1) : 0.5;
    const pointers: PointerMarker[] = [
      { id: 'low', label: 'low', index: low, tone: 'active' },
      {
        id: 'mid',
        label: 'mid',
        index: mid,
        tone: midVal === target ? 'found' : 'compare',
      },
      { id: 'high', label: 'high', index: high, tone: 'active' },
    ];

    if (midVal === target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [low, high],
          ...(boundHops.length > 0
            ? {
                secondaryCells: [...boundHops],
                secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)',
              }
            : {}),
          annotations: { low, mid, high, phase: 'match' },
        },
        highlights: buildWindowHighlights(n, low, high, { [mid]: 'found' }),
        pointers,
        activeLines: [13, 14],
        explanation: `Compare arr[${mid}] (${midVal}) === target (${target}): found at index ${mid}!`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: norm },
      });

      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [mid, mid],
          ...(boundHops.length > 0
            ? {
                secondaryCells: [...boundHops],
                secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)',
              }
            : {}),
          annotations: { foundAt: mid, comparisons },
        },
        highlights: buildWindowHighlights(n, mid, mid, { [mid]: 'found' }),
        pointers: [{ id: 'found', label: 'found', index: mid, tone: 'found' }],
        activeLines: [14],
        explanation: `Return index ${mid} after ${comparisons} comparisons.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return steps;
    }

    const goRight = midVal < target;
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [low, high],
        ...(boundHops.length > 0
          ? { secondaryCells: [...boundHops], secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)' }
          : {}),
        annotations: {
          low,
          mid,
          high,
          phase: goRight ? 'too-low' : 'too-high',
        },
      },
      highlights: buildWindowHighlights(n, low, high, { [mid]: 'compare' }),
      pointers,
      activeLines: goRight ? [13, 15] : [13, 16],
      explanation: goRight
        ? `arr[${mid}] (${midVal}) < target (${target}) — narrow low = ${mid + 1}.`
        : `arr[${mid}] (${midVal}) > target (${target}) — narrow high = ${mid - 1}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: norm },
    });

    if (goRight) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      ...(boundHops.length > 0
        ? { secondaryCells: [...boundHops], secondaryLabel: 'Doubling Bounds (i = 1, 2, 4, 8…)' }
        : {}),
      annotations: { result: -1, comparisons },
    },
    highlights: buildWindowHighlights(n, n, -1),
    activeLines: [18],
    explanation: `Bounded binary search finished with low (${low}) > high (${high}); return -1.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 0.2 },
  });

  return steps;
}

export const exponentialSearchDefinition: AlgorithmDefinition<ArraySearchInput, MemoryCellPayload> =
  {
    id: 'A05',
    slug: 'exponential-search',
    name: 'Exponential Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'repo',
    repoPath: 'Search-Algorithms/Exponential-Search.js',
    stageType: 'memory-cells',
    summary:
      'Doubles the bound index (1, 2, 4, 8…) to bracket the target before running bounded Binary Search.',
    complexity: {
      timeBest: 'O(1)',
      timeAverage: 'O(log i)',
      timeWorst: 'O(log n)',
      space: 'O(1)',
    },
    code: EXPONENTIAL_SEARCH_CODE,
    defaultInput: DEFAULT_INPUT,
    presets: [
      {
        id: 'repo-sample',
        label: 'Repo Sample (Target 13)',
        description: 'Default sorted sample from Search-Algorithms/Exponential-Search.js.',
        data: DEFAULT_INPUT,
      },
      {
        id: 'early-target',
        label: 'Near-Front Hit (O(log i))',
        description: 'Quickly brackets near index 3 before binary search.',
        data: { values: [2, 5, 9, 14, 21, 29, 38, 48, 59, 71, 84, 98], target: 14 },
      },
      {
        id: 'zero-hit',
        label: 'Index Zero Match (O(1))',
        description: 'Immediate hit at arr[0] without entering doubling loop.',
        data: { values: [4, 8, 12, 16, 20, 24, 28, 32], target: 4 },
      },
      {
        id: 'missing-target',
        label: 'Missing Target (-1)',
        description: 'Doubles to the end of the array then fails inside bounded Binary Search.',
        data: { values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21], target: 16 },
      },
    ],
    parseCustomInput: parseSortedArraySearchInput,
    createRandomInput: (): ArraySearchInput => {
      const raw = Array.from({ length: 12 }, () => Math.floor(Math.random() * 88) + 2).sort(
        (a, b) => a - b
      );
      const pickExisting = Math.random() < 0.78;
      const target = pickExisting ? (raw[Math.floor(Math.random() * raw.length)] ?? 0) : 49;
      return { values: raw, target };
    },
    generateSteps: generateExponentialSearchSteps,
  };
