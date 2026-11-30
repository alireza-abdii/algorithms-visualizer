import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type QuickSortInput = readonly number[];

const QUICK_SORT_CODE = [
  'const quickSort = (arr) => {',
  '  if (arr.length <= 1) return arr;',
  '',
  '  const pivot = arr[arr.length - 1];',
  '  const left = [];',
  '  const right = [];',
  '',
  '  for (let i = 0; i < arr.length - 1; i++) {',
  '    if (arr[i] < pivot) {',
  '      left.push(arr[i]);',
  '    } else {',
  '      right.push(arr[i]);',
  '    }',
  '  }',
  '',
  '  return [...quickSort(left), pivot, ...quickSort(right)];',
  '};',
].join('\n');

const REPO_DEFAULT_ARRAY: QuickSortInput = [12, 24, 34, 23, 55, 24, 23, 98, 12, 3, 7, 12, 65];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

function buildQuickHighlights(
  length: number,
  lo: number,
  hi: number,
  settled: ReadonlySet<number>,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    if (settled.has(idx)) {
      highlights[idx] = 'sorted';
    } else if (idx >= lo && idx <= hi) {
      highlights[idx] = 'default';
    } else {
      highlights[idx] = 'eliminated';
    }
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateQuickSortSteps(
  input: QuickSortInput
): readonly VisualizationStep<ArrayBarPayload>[] {
  const arr = [...input];
  const length = arr.length;
  const steps: VisualizationStep<ArrayBarPayload>[] = [];

  if (length === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'array-bars', values: [] },
        highlights: {},
        activeLines: [2],
        explanation: 'Array is empty; nothing to sort.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const minVal = Math.min(...arr);
  const maxVal = Math.max(...arr);
  const range = maxVal - minVal;

  const settled = new Set<number>();
  let comparisons = 0;
  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: {},
    pointers: [
      { id: 'lo', label: 'L', index: 0, tone: 'active' },
      { id: 'hi', label: 'R', index: length - 1, tone: 'pivot' },
    ],
    activeLines: [1],
    explanation: `Initialize Quick Sort across range [0..${length - 1}] (${length} elements).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (length === 1) {
    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: { 0: 'sorted' },
      activeLines: [2],
      explanation: 'Base case: single-element array is already sorted.',
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  const sortPartition = (lo: number, hi: number, depth: number): void => {
    if (lo > hi) {
      return;
    }

    if (lo === hi) {
      settled.add(lo);
      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildQuickHighlights(length, lo, hi, settled, { [lo]: 'sorted' }),
        pointers: [{ id: 'base', label: 'base', index: lo, tone: 'sorted' }],
        activeLines: [2],
        explanation: `Base case: single element arr[${lo}] (${arr[lo]}) is settled in place.`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          steps: stepId,
          recursionDepth: depth,
        }),
      });
      return;
    }

    const pivot = arr[hi];
    if (pivot === undefined) {
      return;
    }
    arrayAccesses++;

    const left: number[] = [];
    const right: number[] = [];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        pivotValue: pivot,
        buckets: [
          { label: '< pivot', items: [] },
          { label: 'pivot', items: [pivot] },
          { label: '>= pivot', items: [] },
        ],
      },
      highlights: buildQuickHighlights(length, lo, hi, settled, { [hi]: 'pivot' }),
      pointers: [
        { id: 'lo', label: 'L', index: lo, tone: 'active' },
        { id: 'pivot', label: 'pivot', index: hi, tone: 'pivot' },
      ],
      activeLines: [4, 5, 6],
      explanation: `Choose last element arr[${hi}] = ${pivot} as pivot for subarray [${lo}..${hi}].`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        steps: stepId,
        recursionDepth: depth,
      }),
      soundEvent: {
        type: 'compare',
        valueNorm: normalizeValue(pivot, minVal, range),
      },
    });

    const localStates: Record<number, SemanticVizState> = { [hi]: 'pivot' };

    for (let idx = lo; idx < hi; idx++) {
      const val = arr[idx];
      if (val === undefined) {
        continue;
      }

      comparisons++;
      arrayAccesses++;

      const goesLeft = val < pivot;
      if (goesLeft) {
        left.push(val);
        localStates[idx] = 'active';
      } else {
        right.push(val);
        localStates[idx] = 'compare';
      }

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          pivotValue: pivot,
          buckets: [
            { label: '< pivot', items: [...left] },
            { label: 'pivot', items: [pivot] },
            { label: '>= pivot', items: [...right] },
          ],
        },
        highlights: buildQuickHighlights(length, lo, hi, settled, {
          ...localStates,
          [idx]: goesLeft ? 'active' : 'compare',
          [hi]: 'pivot',
        }),
        pointers: [
          { id: 'i', label: 'i', index: idx, tone: goesLeft ? 'active' : 'compare' },
          { id: 'pivot', label: 'pivot', index: hi, tone: 'pivot' },
        ],
        activeLines: [8, 9, goesLeft ? 10 : 12],
        explanation: goesLeft
          ? `arr[${idx}] (${val}) < pivot (${pivot}): place ${val} into left partition.`
          : `arr[${idx}] (${val}) >= pivot (${pivot}): place ${val} into right partition.`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          steps: stepId,
          recursionDepth: depth,
        }),
        soundEvent: {
          type: 'compare',
          valueNorm: normalizeValue(val, minVal, range),
        },
      });
    }

    const combined = [...left, pivot, ...right];
    for (let k = 0; k < combined.length; k++) {
      const nextVal = combined[k];
      if (nextVal !== undefined) {
        arr[lo + k] = nextVal;
        arrayAccesses++;
      }
    }
    swaps += combined.length;

    const pivotFinalIndex = lo + left.length;
    settled.add(pivotFinalIndex);

    const postPartitionStates: Record<number, SemanticVizState> = {
      [pivotFinalIndex]: 'found',
    };
    for (let idx = lo; idx < pivotFinalIndex; idx++) {
      postPartitionStates[idx] = 'active';
    }
    for (let idx = pivotFinalIndex + 1; idx <= hi; idx++) {
      postPartitionStates[idx] = 'compare';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        pivotValue: pivot,
        buckets: [
          { label: '< pivot', items: [...left] },
          { label: 'pivot', items: [pivot] },
          { label: '>= pivot', items: [...right] },
        ],
      },
      highlights: buildQuickHighlights(length, lo, hi, settled, postPartitionStates),
      pointers: [
        ...(left.length > 0 ? [{ id: 'lo', label: 'L', index: lo, tone: 'active' as const }] : []),
        { id: 'pivot', label: 'pivot', index: pivotFinalIndex, tone: 'found' },
        ...(right.length > 0
          ? [{ id: 'hi', label: 'R', index: hi, tone: 'compare' as const }]
          : []),
      ],
      activeLines: [16],
      explanation: `Partition complete: pivot ${pivot} locks at index ${pivotFinalIndex}. Recurse on left [${lo}..${
        pivotFinalIndex - 1
      }] (${left.length}) and right [${pivotFinalIndex + 1}..${hi}] (${right.length}).`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        steps: stepId,
        recursionDepth: depth,
      }),
      soundEvent: {
        type: 'swap',
        valueNorm: normalizeValue(pivot, minVal, range),
      },
    });

    sortPartition(lo, pivotFinalIndex - 1, depth + 1);
    sortPartition(pivotFinalIndex + 1, hi, depth + 1);
  };

  sortPartition(0, length - 1, 1);

  for (let idx = 0; idx < length; idx++) {
    settled.add(idx);
  }

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: buildQuickHighlights(length, 0, length - 1, settled),
    activeLines: [16],
    explanation: `Quick Sort complete across ${length} elements (${comparisons} comparisons, ${swaps} partition writes).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const quickSortDefinition: AlgorithmDefinition<QuickSortInput, ArrayBarPayload> = {
  id: 'S05',
  slug: 'quick-sort',
  name: 'Quick Sort',
  category: 'sorting',
  subcategory: 'Divide & Conquer Sorts',
  source: 'repo',
  repoPath: 'Sort-Algorithms/Quick-Sort.js',
  stageType: 'array-bars',
  summary:
    'Partitions elements around a pivot threshold into smaller-left and larger-right subproblems before recursing.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log n)',
    timeWorst: 'O(n²)',
    space: 'O(log n)',
  },
  code: QUICK_SORT_CODE,
  defaultInput: REPO_DEFAULT_ARRAY,
  presets: [
    {
      id: 'repo-default',
      label: 'Repo Default (13 items)',
      description: 'Exact array from Sort-Algorithms/Quick-Sort.js.',
      data: REPO_DEFAULT_ARRAY,
    },
    {
      id: 'balanced',
      label: 'Balanced Partition (9 items)',
      description: 'Splits cleanly into roughly equal left and right partitions.',
      data: [42, 17, 68, 9, 31, 54, 23, 76, 38],
    },
    {
      id: 'already-sorted',
      label: 'Already Sorted (Worst O(n²))',
      description: 'Last-element pivot hits deepest O(n) recursion stack on sorted input.',
      data: [8, 16, 24, 32, 40, 48, 56, 64],
    },
    {
      id: 'duplicates',
      label: 'Many Duplicates',
      description: 'Shows values equal to pivot routed into the >= pivot partition.',
      data: [20, 10, 20, 35, 10, 20, 5, 35],
    },
  ],
  parseCustomInput: (raw: string): QuickSortInput | null => {
    const nums = raw
      .split(/[,\s]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)
      .map((token) => Number(token));

    if (nums.length < 2 || nums.length > 20 || nums.some((num) => !Number.isFinite(num))) {
      return null;
    }
    return nums;
  },
  createRandomInput: (): QuickSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 90) + 5),
  generateSteps: generateQuickSortSteps,
};
