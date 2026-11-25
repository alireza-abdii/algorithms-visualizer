import { createMetricSnapshot } from '@/algorithms/registry';
import {
  parseArraySearchCustomInput,
  type ArraySearchInput,
} from '@/algorithms/searching/linearSearch';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const BINARY_SEARCH_CODE = [
  'const binarySearch = (arr, target) => {',
  '  let left = 0;',
  '  let right = arr.length - 1;',
  '',
  '  while (left <= right) {',
  '    const mid = Math.floor((left + right) / 2);',
  '',
  '    if (arr[mid] === target) return mid;',
  '    if (arr[mid] < target) {',
  '      left = mid + 1;',
  '    } else {',
  '      right = mid - 1;',
  '    }',
  '  }',
  '',
  '  return -1;',
  '};',
].join('\n');

const REPO_SAMPLE_SORTED = [12, 24, 34, 23, 55, 24, 23, 98, 12, 3, 7, 12, 65].sort(
  (a, b) => a - b
);

const DEFAULT_INPUT: ArraySearchInput = {
  values: REPO_SAMPLE_SORTED,
  target: 23,
};

function buildRangeHighlights(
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

function buildBoundPointers(
  left: number,
  right: number,
  mid?: { index: number; tone: SemanticVizState }
): PointerMarker[] {
  const pointers: PointerMarker[] = [
    { id: 'left', label: 'left', index: left, tone: 'active' },
  ];
  if (mid !== undefined) {
    pointers.push({ id: 'mid', label: 'mid', index: mid.index, tone: mid.tone });
  }
  pointers.push({ id: 'right', label: 'right', index: right, tone: 'active' });
  return pointers;
}

export function parseSortedArraySearchInput(raw: string): ArraySearchInput | null {
  const parsed = parseArraySearchCustomInput(raw);
  if (!parsed) {
    return null;
  }
  const sortedValues = [...parsed.values].sort((a, b) => a - b);
  return {
    values: sortedValues,
    target: parsed.target,
  };
}

export function generateBinarySearchSteps(
  input: ArraySearchInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const wasSorted = input.values.every((val, idx, arr) => idx === 0 || (arr[idx - 1] ?? val) <= val);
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
        activeLines: [16],
        explanation: `Array is empty; target ${target} cannot be found (return -1).`,
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let left = 0;
  let right = n - 1;
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      windowRange: [left, right],
      annotations: { left, right, status: 'init' },
    },
    highlights: buildRangeHighlights(n, left, right),
    pointers: buildBoundPointers(left, right),
    activeLines: [1, 2, 3],
    explanation: wasSorted
      ? `Initialize Binary Search bounds left = 0, right = ${right} for target = ${target}.`
      : `Sorted input ascending first, then set left = 0, right = ${right} for target = ${target}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    const midValue = values[mid];
    if (midValue === undefined) {
      break;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [left, right],
        annotations: { left, mid, right, status: 'midpoint' },
      },
      highlights: buildRangeHighlights(n, left, right, { [mid]: 'pivot' }),
      pointers: buildBoundPointers(left, right, { index: mid, tone: 'pivot' }),
      activeLines: [5, 6],
      explanation: `Compute midpoint mid = floor((${left} + ${right}) / 2) = ${mid}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    });

    comparisons++;
    arrayAccesses++;
    const norm = n > 1 ? mid / (n - 1) : 0.5;

    if (midValue === target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [left, right],
          annotations: { left, mid, right, status: 'match' },
        },
        highlights: buildRangeHighlights(n, left, right, { [mid]: 'found' }),
        pointers: buildBoundPointers(left, right, { index: mid, tone: 'found' }),
        activeLines: [8],
        explanation: `Compare arr[${mid}] (${midValue}) === target (${target}): exact match!`,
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
          annotations: { foundAt: mid, comparisons },
        },
        highlights: buildRangeHighlights(n, mid, mid, { [mid]: 'found' }),
        pointers: [{ id: 'found', label: 'found', index: mid, tone: 'found' }],
        activeLines: [8],
        explanation: `Return index ${mid} after ${comparisons} comparison${comparisons === 1 ? '' : 's'}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });

      return steps;
    }

    const goRight = midValue < target;
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [left, right],
        annotations: {
          left,
          mid,
          right,
          status: goRight ? 'too-low' : 'too-high',
        },
      },
      highlights: buildRangeHighlights(n, left, right, { [mid]: 'compare' }),
      pointers: buildBoundPointers(left, right, { index: mid, tone: 'compare' }),
      activeLines: goRight ? [8, 9] : [8, 9, 11],
      explanation: goRight
        ? `arr[${mid}] (${midValue}) < target (${target}) — discard left half [${left}..${mid}].`
        : `arr[${mid}] (${midValue}) > target (${target}) — discard right half [${mid}..${right}].`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: norm },
    });

    if (goRight) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }

    const hasWindow = left <= right;
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        ...(hasWindow ? { windowRange: [left, right] as const } : {}),
        annotations: {
          left,
          right,
          status: hasWindow ? 'narrowed' : 'exhausted',
        },
      },
      highlights: buildRangeHighlights(n, left, right),
      pointers: hasWindow ? buildBoundPointers(left, right) : undefined,
      activeLines: goRight ? [10] : [12],
      explanation: hasWindow
        ? goRight
          ? `Shift left = mid + 1 = ${left}; active interval narrows to [${left}..${right}].`
          : `Shift right = mid - 1 = ${right}; active interval narrows to [${left}..${right}].`
        : `Pointer crossed (left = ${left} > right = ${right}); remaining interval is empty.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    });
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      annotations: { result: -1, comparisons },
    },
    highlights: buildRangeHighlights(n, n, -1),
    activeLines: [16],
    explanation: `Target ${target} is not present in the sorted array; return -1.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 0.2 },
  });

  return steps;
}

export const binarySearchDefinition: AlgorithmDefinition<ArraySearchInput, MemoryCellPayload> = {
  id: 'A02',
  slug: 'binary-search',
  name: 'Binary Search',
  category: 'searching',
  subcategory: '1D Array Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Binary-Search.js',
  stageType: 'memory-cells',
  summary:
    'Halves a sorted search interval on every comparison using sliding left, mid, and right pointers.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(log n)',
    timeWorst: 'O(log n)',
    space: 'O(1)',
  },
  code: BINARY_SEARCH_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample (Target 23)',
      description: 'Sorted sample from Search-Algorithms/Binary-Search.js searching for 23.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'uniform-hit',
      label: 'Upper-Half Hit (Target 44)',
      description: 'Demonstrates repeated right-half narrowing toward index 7.',
      data: { values: [4, 9, 13, 18, 25, 31, 37, 44, 52, 61, 74], target: 44 },
    },
    {
      id: 'edge-left',
      label: 'Minimum Boundary (Target 5)',
      description: 'Repeatedly halves downward until reaching index 0.',
      data: { values: [5, 11, 16, 22, 29, 34, 41, 48, 56, 63], target: 5 },
    },
    {
      id: 'not-found',
      label: 'Target Missing (-1)',
      description: 'Crosses left > right after O(log n) probes and returns -1.',
      data: { values: [2, 8, 14, 19, 27, 33, 45, 58, 72], target: 30 },
    },
  ],
  parseCustomInput: parseSortedArraySearchInput,
  createRandomInput: (): ArraySearchInput => {
    const raw = Array.from({ length: 11 }, () => Math.floor(Math.random() * 89) + 3).sort(
      (a, b) => a - b
    );
    const pickExisting = Math.random() < 0.78;
    const target = pickExisting
      ? raw[Math.floor(Math.random() * raw.length)] ?? 0
      : 50;
    return { values: raw, target };
  },
  generateSteps: generateBinarySearchSteps,
};
