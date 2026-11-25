import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type BubbleSortInput = readonly number[];

const BUBBLE_SORT_CODE = [
  'const bubbleSort = (arr) => {',
  '  let n = arr.length - 1;',
  '  let swapped;',
  '',
  '  do {',
  '    swapped = false;',
  '    for (let i = 0; i < n; i++) {',
  '      if (arr[i] > arr[i + 1]) {',
  '        [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];',
  '        swapped = true;',
  '      }',
  '    }',
  '    n--;',
  '  } while (swapped);',
  '',
  '  return arr;',
  '};',
].join('\n');

const REPO_DEFAULT_ARRAY: BubbleSortInput = [
  12, 24, 34, 23, 55, 24, 23, 98, 12, 3, 7, 12, 65,
];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

function buildSortedHighlights(
  length: number,
  sortedFrom: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    if (idx >= sortedFrom) {
      highlights[idx] = 'sorted';
    }
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateBubbleSortSteps(
  input: BubbleSortInput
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
        activeLines: [16],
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

  let n = length - 1;
  let sortedFrom = length;
  let pass = 0;
  let swapped = false;

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: {},
    pointers: [{ id: 'bound', label: 'n', index: n, tone: 'pivot' }],
    activeLines: [2, 3],
    explanation: `Initialize Bubble Sort over ${length} elements with upper pass boundary n = ${n}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (length === 1) {
    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: { 0: 'sorted' },
      activeLines: [16],
      explanation: 'Single-element array is trivially sorted.',
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  do {
    swapped = false;
    pass++;

    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: buildSortedHighlights(length, sortedFrom),
      pointers: [{ id: 'bound', label: 'n', index: Math.max(0, n), tone: 'pivot' }],
      activeLines: [5, 6],
      explanation: `Pass ${pass}: reset swapped = false and scan adjacent pairs from index 0 up to ${n - 1}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    });

    for (let i = 0; i < n; i++) {
      const leftVal = arr[i];
      const rightVal = arr[i + 1];
      if (leftVal === undefined || rightVal === undefined) {
        continue;
      }

      comparisons++;
      arrayAccesses += 2;

      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildSortedHighlights(length, sortedFrom, {
          [i]: 'compare',
          [i + 1]: 'compare',
        }),
        pointers: [
          { id: 'i', label: 'i', index: i, tone: 'compare' },
          { id: 'next', label: 'i+1', index: i + 1, tone: 'compare' },
          { id: 'bound', label: 'n', index: n, tone: 'pivot' },
        ],
        activeLines: [7, 8],
        explanation: `Compare arr[${i}] (${leftVal}) > arr[${i + 1}] (${rightVal}): ${
          leftVal > rightVal ? 'out of order, swap required.' : 'already in order, keep positions.'
        }`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'compare',
          valueNorm: normalizeValue(Math.max(leftVal, rightVal), minVal, range),
        },
      });

      if (leftVal > rightVal) {
        arr[i] = rightVal;
        arr[i + 1] = leftVal;
        swaps++;
        arrayAccesses += 4;
        swapped = true;

        steps.push({
          id: stepId++,
          payload: { kind: 'array-bars', values: [...arr] },
          highlights: buildSortedHighlights(length, sortedFrom, {
            [i]: 'swap',
            [i + 1]: 'swap',
          }),
          pointers: [
            { id: 'i', label: 'i', index: i, tone: 'swap' },
            { id: 'next', label: 'i+1', index: i + 1, tone: 'swap' },
            { id: 'bound', label: 'n', index: n, tone: 'pivot' },
          ],
          activeLines: [9, 10],
          explanation: `Swap ${leftVal} and ${rightVal} so the larger value bubbles right to index ${i + 1}; set swapped = true.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: 'swap',
            valueNorm: normalizeValue(leftVal, minVal, range),
          },
        });
      }
    }

    sortedFrom = Math.max(0, n);
    n--;

    if (swapped && n > 0) {
      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildSortedHighlights(length, sortedFrom),
        pointers: [{ id: 'bound', label: 'n', index: n, tone: 'pivot' }],
        activeLines: [13, 14],
        explanation: `End of pass ${pass}: element at index ${sortedFrom} (${arr[sortedFrom]}) is settled. Decrement n to ${n} and continue.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      });
    } else if (!swapped) {
      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildSortedHighlights(length, 0),
        activeLines: [14],
        explanation: `Early exit after pass ${pass}: no swaps occurred (swapped === false), proving the remaining prefix is already sorted.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      });
    }
  } while (swapped && n > 0);

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: buildSortedHighlights(length, 0),
    activeLines: [16],
    explanation: `Bubble Sort complete in ${pass} pass${pass === 1 ? '' : 'es'} (${comparisons} comparisons, ${swaps} swaps).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const bubbleSortDefinition: AlgorithmDefinition<BubbleSortInput, ArrayBarPayload> = {
  id: 'S01',
  slug: 'bubble-sort',
  name: 'Bubble Sort (Early-Exit)',
  category: 'sorting',
  subcategory: 'Comparison Sorts',
  source: 'repo',
  repoPath: 'Sort-Algorithms/Bubble-Sort.js',
  stageType: 'array-bars',
  summary:
    'Repeatedly steps through adjacent pairs, swapping out-of-order elements with early-exit detection when an entire pass makes zero swaps.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
  },
  code: BUBBLE_SORT_CODE,
  defaultInput: REPO_DEFAULT_ARRAY,
  presets: [
    {
      id: 'repo-default',
      label: 'Repo Default (13 items)',
      description: 'Exact array from Sort-Algorithms/Bubble-Sort.js with duplicate values.',
      data: REPO_DEFAULT_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact (7 items)',
      description: 'Short unsorted array ideal for stepping through every swap.',
      data: [34, 12, 55, 7, 23, 41, 18],
    },
    {
      id: 'nearly-sorted',
      label: 'Nearly Sorted (Early-Exit)',
      description: 'Demonstrates early termination in 2 passes when swapped stays false.',
      data: [5, 11, 18, 29, 24, 38, 45, 52],
    },
    {
      id: 'reversed',
      label: 'Reverse Sorted (Worst Case)',
      description: 'Descending sequence triggering maximum O(n²) comparisons and swaps.',
      data: [72, 61, 49, 38, 27, 15, 6],
    },
  ],
  parseCustomInput: (raw: string): BubbleSortInput | null => {
    const nums = raw
      .split(/[,\s]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)
      .map((token) => Number(token));

    if (nums.length < 2 || nums.length > 24 || nums.some((num) => !Number.isFinite(num))) {
      return null;
    }
    return nums;
  },
  createRandomInput: (): BubbleSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 92) + 5),
  generateSteps: generateBubbleSortSteps,
};
