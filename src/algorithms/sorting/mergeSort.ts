import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type MergeSortInput = readonly number[];

const MERGE_SORT_CODE = [
  'const mergeSort = (arr) => {',
  '  if (arr.length <= 1) return arr;',
  '',
  '  const mid = Math.floor(arr.length / 2);',
  '  const left = mergeSort(arr.slice(0, mid));',
  '  const right = mergeSort(arr.slice(mid));',
  '',
  '  return merge(left, right);',
  '};',
  '',
  'const merge = (left, right) => {',
  '  const result = [];',
  '  let i = 0;',
  '  let j = 0;',
  '',
  '  while (i < left.length && j < right.length) {',
  '    if (left[i] < right[j]) {',
  '      result.push(left[i++]);',
  '    } else {',
  '      result.push(right[j++]);',
  '    }',
  '  }',
  '',
  '  return result.concat(left.slice(i)).concat(right.slice(j));',
  '};',
].join('\n');

const REPO_DEFAULT_ARRAY: MergeSortInput = [
  12, 24, 34, 23, 55, 24, 23, 98, 12, 3, 7, 12, 65,
];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

function buildRangeHighlights(
  length: number,
  lo: number,
  hi: number,
  insideDefault: SemanticVizState = 'default',
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    highlights[idx] = idx >= lo && idx <= hi ? insideDefault : 'eliminated';
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateMergeSortSteps(
  input: MergeSortInput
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
      { id: 'hi', label: 'R', index: length - 1, tone: 'active' },
    ],
    activeLines: [1],
    explanation: `Initialize recursive Merge Sort across range [0..${length - 1}] (${length} elements).`,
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

  const sortRange = (lo: number, hi: number, depth: number): void => {
    if (lo >= hi) {
      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildRangeHighlights(length, lo, hi, 'sorted'),
        pointers: [{ id: 'base', label: 'base', index: lo, tone: 'sorted' }],
        activeLines: [2],
        explanation: `Base case at index ${lo} (${arr[lo]}): subarray of length 1 is trivially sorted.`,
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

    const midOffset = Math.floor((hi - lo + 1) / 2);
    const mid = lo + midOffset; // start of right half

    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: buildRangeHighlights(length, lo, hi, 'active', {
        [mid]: 'pivot',
      }),
      pointers: [
        { id: 'lo', label: 'L', index: lo, tone: 'active' },
        { id: 'mid', label: 'mid', index: mid, tone: 'pivot' },
        { id: 'hi', label: 'R', index: hi, tone: 'active' },
      ],
      activeLines: [4, 5, 6],
      explanation: `Split range [${lo}..${hi}] at mid = ${mid} into left [${lo}..${mid - 1}] and right [${mid}..${hi}].`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        steps: stepId,
        recursionDepth: depth,
      }),
    });

    sortRange(lo, mid - 1, depth + 1);
    sortRange(mid, hi, depth + 1);

    const leftHalf = arr.slice(lo, mid);
    const rightHalf = arr.slice(mid, hi + 1);
    const result: number[] = [];
    let i = 0;
    let j = 0;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [],
        auxiliaryLabel: `Merge Buffer ([${lo}..${hi}])`,
      },
      highlights: buildRangeHighlights(length, lo, hi, 'default', {
        [lo]: 'active',
        [mid]: 'pivot',
      }),
      pointers: [
        { id: 'i', label: 'i', index: lo, tone: 'active' },
        { id: 'j', label: 'j', index: mid, tone: 'pivot' },
      ],
      activeLines: [8, 11, 12, 13, 14],
      explanation: `Begin merge([${leftHalf.join(', ')}], [${rightHalf.join(', ')}]) for range [${lo}..${hi}].`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        steps: stepId,
        recursionDepth: depth,
      }),
    });

    while (i < leftHalf.length && j < rightHalf.length) {
      const leftVal = leftHalf[i];
      const rightVal = rightHalf[j];
      if (leftVal === undefined || rightVal === undefined) {
        break;
      }

      const leftIdx = lo + i;
      const rightIdx = mid + j;
      comparisons++;
      arrayAccesses += 2;

      const pickLeft = leftVal < rightVal;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          auxiliaryValues: [...result],
          auxiliaryLabel: `Merge Buffer ([${lo}..${hi}])`,
        },
        highlights: buildRangeHighlights(length, lo, hi, 'default', {
          [leftIdx]: 'compare',
          [rightIdx]: 'compare',
        }),
        pointers: [
          { id: 'i', label: 'i', index: leftIdx, tone: 'compare' },
          { id: 'j', label: 'j', index: rightIdx, tone: 'compare' },
        ],
        activeLines: [16, 17],
        explanation: `Compare left[${i}] (${leftVal}) < right[${j}] (${rightVal}): push ${
          pickLeft ? `${leftVal} from left` : `${rightVal} from right`
        } into merge buffer.`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          steps: stepId,
          recursionDepth: depth,
        }),
        soundEvent: {
          type: 'compare',
          valueNorm: normalizeValue(Math.min(leftVal, rightVal), minVal, range),
        },
      });

      if (pickLeft) {
        result.push(leftVal);
        i++;
      } else {
        result.push(rightVal);
        j++;
      }
      swaps++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          auxiliaryValues: [...result],
          auxiliaryLabel: `Merge Buffer ([${lo}..${hi}])`,
        },
        highlights: buildRangeHighlights(length, lo, hi, 'default', {
          [pickLeft ? leftIdx : rightIdx]: 'found',
        }),
        pointers: [
          ...(i < leftHalf.length
            ? [{ id: 'i', label: 'i', index: lo + i, tone: 'active' as const }]
            : []),
          ...(j < rightHalf.length
            ? [{ id: 'j', label: 'j', index: mid + j, tone: 'pivot' as const }]
            : []),
        ],
        activeLines: [pickLeft ? 18 : 20],
        explanation: `Appended ${pickLeft ? leftVal : rightVal} to merge buffer: [${result.join(', ')}].`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          steps: stepId,
          recursionDepth: depth,
        }),
      });
    }

    if (i < leftHalf.length || j < rightHalf.length) {
      while (i < leftHalf.length) {
        const val = leftHalf[i];
        if (val !== undefined) {
          result.push(val);
          swaps++;
          arrayAccesses++;
        }
        i++;
      }
      while (j < rightHalf.length) {
        const val = rightHalf[j];
        if (val !== undefined) {
          result.push(val);
          swaps++;
          arrayAccesses++;
        }
        j++;
      }

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          auxiliaryValues: [...result],
          auxiliaryLabel: `Merge Buffer ([${lo}..${hi}])`,
        },
        highlights: buildRangeHighlights(length, lo, hi, 'active'),
        activeLines: [24],
        explanation: `Append remaining tail elements to complete merge buffer [${result.join(', ')}].`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          steps: stepId,
          recursionDepth: depth,
        }),
      });
    }

    for (let k = 0; k < result.length; k++) {
      const mergedVal = result[k];
      if (mergedVal !== undefined) {
        arr[lo + k] = mergedVal;
        arrayAccesses++;
      }
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...result],
        auxiliaryLabel: `Merged Output Written to [${lo}..${hi}]`,
      },
      highlights: buildRangeHighlights(length, lo, hi, 'sorted'),
      pointers: [
        { id: 'lo', label: 'L', index: lo, tone: 'sorted' },
        { id: 'hi', label: 'R', index: hi, tone: 'sorted' },
      ],
      activeLines: [8, 24],
      explanation: `Write sorted range [${lo}..${hi}] back into array: [${result.join(', ')}].`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        steps: stepId,
        recursionDepth: depth,
      }),
      soundEvent: {
        type: 'swap',
        valueNorm: normalizeValue(result[result.length - 1] ?? minVal, minVal, range),
      },
    });
  };

  sortRange(0, length - 1, 1);

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: buildRangeHighlights(length, 0, length - 1, 'sorted'),
    activeLines: [8],
    explanation: `Merge Sort complete across ${length} elements (${comparisons} comparisons, ${swaps} buffer writes).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const mergeSortDefinition: AlgorithmDefinition<MergeSortInput, ArrayBarPayload> = {
  id: 'S04',
  slug: 'merge-sort',
  name: 'Merge Sort',
  category: 'sorting',
  subcategory: 'Divide & Conquer Sorts',
  source: 'repo',
  repoPath: 'Sort-Algorithms/Merge-Sort.js',
  stageType: 'array-bars',
  summary:
    'Recursively bisects the array and zippers sorted left and right subarrays in linear time using a merge buffer.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log n)',
    timeWorst: 'O(n log n)',
    space: 'O(n)',
  },
  code: MERGE_SORT_CODE,
  defaultInput: REPO_DEFAULT_ARRAY,
  presets: [
    {
      id: 'repo-default',
      label: 'Repo Default (13 items)',
      description: 'Exact array from Sort-Algorithms/Merge-Sort.js.',
      data: REPO_DEFAULT_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact Power-of-2 (8 items)',
      description: 'Balanced 8-element tree splitting cleanly into halves.',
      data: [38, 27, 43, 3, 9, 82, 10, 19],
    },
    {
      id: 'reversed',
      label: 'Reverse Sorted (8 items)',
      description: 'Guaranteed O(n log n) scaling even on descending input.',
      data: [64, 52, 41, 33, 25, 18, 11, 4],
    },
    {
      id: 'duplicates',
      label: 'Many Duplicates',
      description: 'Shows predictable merge zippering with repeated values.',
      data: [18, 7, 18, 42, 7, 29, 18, 7],
    },
  ],
  parseCustomInput: (raw: string): MergeSortInput | null => {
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
  createRandomInput: (): MergeSortInput =>
    Array.from({ length: 8 }, () => Math.floor(Math.random() * 90) + 5),
  generateSteps: generateMergeSortSteps,
};
