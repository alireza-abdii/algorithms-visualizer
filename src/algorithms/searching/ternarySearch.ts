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

const TERNARY_SEARCH_CODE = [
  'const ternarySearch = (arr, target, low, high) => {',
  '  if (low > high) return -1;',
  '',
  '  const mid1 = low + Math.floor((high - low) / 3);',
  '  const mid2 = high - Math.floor((high - low) / 3);',
  '',
  '  if (arr[mid1] === target) return mid1;',
  '  if (arr[mid2] === target) return mid2;',
  '',
  '  if (target < arr[mid1]) {',
  '    return ternarySearch(arr, target, low, mid1 - 1);',
  '  } else if (target > arr[mid2]) {',
  '    return ternarySearch(arr, target, mid2 + 1, high);',
  '  } else {',
  '    return ternarySearch(arr, target, mid1 + 1, mid2 - 1);',
  '  }',
  '};',
].join('\n');

const DEFAULT_INPUT: ArraySearchInput = {
  values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19],
  target: 13,
};

function buildRangeHighlights(
  length: number,
  low: number,
  high: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    if (idx < low || idx > high) {
      highlights[idx] = 'eliminated';
    }
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

function buildTernaryPointers(
  low: number,
  high: number,
  mid1?: { index: number; tone: SemanticVizState },
  mid2?: { index: number; tone: SemanticVizState }
): PointerMarker[] {
  const pointers: PointerMarker[] = [{ id: 'low', label: 'low', index: low, tone: 'active' }];
  if (mid1 !== undefined) {
    pointers.push({ id: 'mid1', label: 'mid1', index: mid1.index, tone: mid1.tone });
  }
  if (mid2 !== undefined) {
    pointers.push({ id: 'mid2', label: 'mid2', index: mid2.index, tone: mid2.tone });
  }
  pointers.push({ id: 'high', label: 'high', index: high, tone: 'active' });
  return pointers;
}

export function generateTernarySearchSteps(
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
        activeLines: [2],
        explanation: `Array is empty; target ${target} cannot be found (return -1).`,
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;
  const callStack: string[] = [];

  function recurse(low: number, high: number, depth: number): number {
    callStack.push(`[${low}..${high}]`);

    if (low > high) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          secondaryCells: [...callStack],
          secondaryLabel: 'Recursion Call Stack',
          annotations: { depth, low, high, result: -1 },
        },
        highlights: buildRangeHighlights(n, n, -1),
        activeLines: [2],
        explanation: `Base case low (${low}) > high (${high}) at depth ${depth} — target ${target} not found; return -1.`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'complete', valueNorm: 0.2 },
      });
      return -1;
    }

    const third = Math.floor((high - low) / 3);
    const mid1 = low + third;
    const mid2 = high - third;
    const val1 = values[mid1];
    const val2 = values[mid2];
    if (val1 === undefined || val2 === undefined) {
      return -1;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [low, high],
        secondaryCells: [...callStack],
        secondaryLabel: 'Recursion Call Stack',
        annotations: { depth, low, mid1, mid2, high },
      },
      highlights: buildRangeHighlights(n, low, high, {
        [mid1]: 'pivot',
        [mid2]: 'pivot',
      }),
      pointers: buildTernaryPointers(
        low,
        high,
        { index: mid1, tone: 'pivot' },
        { index: mid2, tone: 'pivot' }
      ),
      activeLines: [4, 5],
      explanation:
        depth === 1 && !wasSorted
          ? `Sorted input ascending. Depth ${depth}: trisect [${low}..${high}] at mid1 = ${mid1}, mid2 = ${mid2}.`
          : `Depth ${depth}: trisect active interval [${low}..${high}] at mid1 = ${mid1}, mid2 = ${mid2}.`,
      metrics: createMetricSnapshot({
        comparisons,
        arrayAccesses,
        recursionDepth: depth,
        steps: stepId,
      }),
    });

    comparisons++;
    arrayAccesses++;
    if (val1 === target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [mid1, mid1],
          secondaryCells: [...callStack],
          secondaryLabel: 'Recursion Call Stack',
          annotations: { depth, foundAt: mid1, comparisons },
        },
        highlights: buildRangeHighlights(n, mid1, mid1, { [mid1]: 'found' }),
        pointers: [{ id: 'found', label: 'mid1=found', index: mid1, tone: 'found' }],
        activeLines: [7],
        explanation: `arr[mid1=${mid1}] (${val1}) === target (${target}) — return ${mid1}!`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return mid1;
    }

    comparisons++;
    arrayAccesses++;
    if (val2 === target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [mid2, mid2],
          secondaryCells: [...callStack],
          secondaryLabel: 'Recursion Call Stack',
          annotations: { depth, foundAt: mid2, comparisons },
        },
        highlights: buildRangeHighlights(n, mid2, mid2, { [mid2]: 'found' }),
        pointers: [{ id: 'found', label: 'mid2=found', index: mid2, tone: 'found' }],
        activeLines: [8],
        explanation: `arr[mid2=${mid2}] (${val2}) === target (${target}) — return ${mid2}!`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return mid2;
    }

    const norm = n > 1 ? ((mid1 + mid2) / 2) / (n - 1) : 0.5;

    if (target < val1) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [low, high],
          secondaryCells: [...callStack],
          secondaryLabel: 'Recursion Call Stack',
          annotations: { depth, branch: 'left-third', next: `[${low}..${mid1 - 1}]` },
        },
        highlights: buildRangeHighlights(n, low, high, {
          [mid1]: 'compare',
          [mid2]: 'eliminated',
        }),
        pointers: buildTernaryPointers(
          low,
          high,
          { index: mid1, tone: 'compare' },
          { index: mid2, tone: 'eliminated' }
        ),
        activeLines: [10, 11],
        explanation: `target (${target}) < arr[mid1=${mid1}] (${val1}) — discard right two-thirds and recurse into [${low}..${mid1 - 1}].`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });
      return recurse(low, mid1 - 1, depth + 1);
    }

    if (target > val2) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [low, high],
          secondaryCells: [...callStack],
          secondaryLabel: 'Recursion Call Stack',
          annotations: { depth, branch: 'right-third', next: `[${mid2 + 1}..${high}]` },
        },
        highlights: buildRangeHighlights(n, low, high, {
          [mid1]: 'eliminated',
          [mid2]: 'compare',
        }),
        pointers: buildTernaryPointers(
          low,
          high,
          { index: mid1, tone: 'eliminated' },
          { index: mid2, tone: 'compare' }
        ),
        activeLines: [12, 13],
        explanation: `target (${target}) > arr[mid2=${mid2}] (${val2}) — discard left two-thirds and recurse into [${mid2 + 1}..${high}].`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });
      return recurse(mid2 + 1, high, depth + 1);
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [low, high],
        secondaryCells: [...callStack],
        secondaryLabel: 'Recursion Call Stack',
        annotations: { depth, branch: 'middle-third', next: `[${mid1 + 1}..${mid2 - 1}]` },
      },
      highlights: buildRangeHighlights(n, low, high, {
        [mid1]: 'compare',
        [mid2]: 'compare',
      }),
      pointers: buildTernaryPointers(
        low,
        high,
        { index: mid1, tone: 'compare' },
        { index: mid2, tone: 'compare' }
      ),
      activeLines: [14, 15],
      explanation: `arr[mid1=${mid1}] (${val1}) < target (${target}) < arr[mid2=${mid2}] (${val2}) — recurse into middle third [${mid1 + 1}..${mid2 - 1}].`,
      metrics: createMetricSnapshot({
        comparisons,
        arrayAccesses,
        recursionDepth: depth,
        steps: stepId,
      }),
      soundEvent: { type: 'compare', valueNorm: norm },
    });
    return recurse(mid1 + 1, mid2 - 1, depth + 1);
  }

  recurse(0, n - 1, 1);
  return steps;
}

export const ternarySearchDefinition: AlgorithmDefinition<ArraySearchInput, MemoryCellPayload> = {
  id: 'A06',
  slug: 'ternary-search',
  name: 'Ternary Search',
  category: 'searching',
  subcategory: '1D Array Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Ternary-Search.js',
  stageType: 'memory-cells',
  summary:
    'Trisects a sorted range with mid1 and mid2 probes, discarding two-thirds of candidates per step.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(log₃ n)',
    timeWorst: 'O(log₃ n)',
    space: 'O(log₃ n)',
  },
  code: TERNARY_SEARCH_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample (Target 13)',
      description: 'Default sorted sample from Search-Algorithms/Ternary-Search.js.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'middle-third',
      label: 'Middle Third Hit (Target 22)',
      description: 'Prunes both outer thirds to isolate the center partition.',
      data: { values: [2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46], target: 22 },
    },
    {
      id: 'left-third',
      label: 'Left Third Recursion (Target 7)',
      description: 'Descends left repeatedly until mid1 lands on 7.',
      data: { values: [3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 43], target: 7 },
    },
    {
      id: 'missing-target',
      label: 'Target Missing (-1)',
      description: 'Crosses low > high inside the base case and returns -1.',
      data: { values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], target: 12 },
    },
  ],
  parseCustomInput: parseSortedArraySearchInput,
  createRandomInput: (): ArraySearchInput => {
    const raw = Array.from({ length: 12 }, () => Math.floor(Math.random() * 88) + 2).sort(
      (a, b) => a - b
    );
    const pickExisting = Math.random() < 0.78;
    const target = pickExisting
      ? raw[Math.floor(Math.random() * raw.length)] ?? 0
      : 53;
    return { values: raw, target };
  },
  generateSteps: generateTernarySearchSteps,
};
