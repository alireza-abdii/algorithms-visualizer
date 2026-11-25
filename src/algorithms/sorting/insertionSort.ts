import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type InsertionSortInput = readonly number[];

const INSERTION_SORT_CODE = [
  'const insertionSort = (arr) => {',
  '  for (let i = 1; i < arr.length; i++) {',
  '    const key = arr[i];',
  '    let j = i - 1;',
  '',
  '    while (j >= 0 && arr[j] > key) {',
  '      arr[j + 1] = arr[j];',
  '      j--;',
  '    }',
  '',
  '    arr[j + 1] = key;',
  '  }',
  '  return arr;',
  '};',
].join('\n');

const REPO_DEFAULT_ARRAY: InsertionSortInput = [
  12, 24, 34, 23, 55, 24, 23, 98, 12, 3, 7, 12, 65,
];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

function buildPrefixHighlights(
  sortedEndInclusive: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx <= sortedEndInclusive; idx++) {
    highlights[idx] = 'sorted';
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateInsertionSortSteps(
  input: InsertionSortInput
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
        activeLines: [13],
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
    highlights: { 0: 'sorted' },
    pointers: [{ id: 'sorted-end', label: 'sorted', index: 0, tone: 'sorted' }],
    activeLines: [2],
    explanation: `Initialize Insertion Sort: index 0 (${arr[0]}) forms the initial 1-element sorted prefix.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (length === 1) {
    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: { 0: 'sorted' },
      activeLines: [13],
      explanation: 'Single-element array is already sorted.',
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  for (let i = 1; i < length; i++) {
    const key = arr[i];
    if (key === undefined) {
      continue;
    }

    arrayAccesses++;
    let j = i - 1;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        pivotValue: key,
        auxiliaryValues: [key],
        auxiliaryLabel: 'Lifted Key (key = arr[i])',
      },
      highlights: buildPrefixHighlights(i - 1, {
        [i]: 'pivot',
      }),
      pointers: [
        { id: 'i', label: 'i (key)', index: i, tone: 'pivot' },
        { id: 'j', label: 'j', index: j, tone: 'active' },
      ],
      activeLines: [2, 3, 4],
      explanation: `Lift key = arr[${i}] (${key}) and start scanning left from j = ${j} in the sorted prefix.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'compare',
        valueNorm: normalizeValue(key, minVal, range),
      },
    });

    while (j >= 0) {
      const currentVal = arr[j];
      if (currentVal === undefined) {
        break;
      }

      comparisons++;
      arrayAccesses++;

      const shouldShift = currentVal > key;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          pivotValue: key,
          auxiliaryValues: [key],
          auxiliaryLabel: 'Lifted Key (key = arr[i])',
        },
        highlights: buildPrefixHighlights(i - 1, {
          [j]: 'compare',
          [j + 1]: 'active',
        }),
        pointers: [
          { id: 'j', label: 'j', index: j, tone: 'compare' },
          { id: 'slot', label: 'j+1', index: j + 1, tone: 'active' },
        ],
        activeLines: [6],
        explanation: shouldShift
          ? `Compare arr[${j}] (${currentVal}) > key (${key}): true — shift ${currentVal} right to index ${j + 1}.`
          : `Compare arr[${j}] (${currentVal}) > key (${key}): false — sorted insertion slot found at index ${j + 1}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'compare',
          valueNorm: normalizeValue(currentVal, minVal, range),
        },
      });

      if (!shouldShift) {
        break;
      }

      arr[j + 1] = currentVal;
      swaps++;
      arrayAccesses += 2;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          pivotValue: key,
          auxiliaryValues: [key],
          auxiliaryLabel: 'Lifted Key (key = arr[i])',
        },
        highlights: buildPrefixHighlights(i, {
          [j]: 'active',
          [j + 1]: 'swap',
        }),
        pointers: [
          { id: 'j', label: 'j', index: j, tone: 'active' },
          { id: 'jnext', label: 'j+1', index: j + 1, tone: 'swap' },
        ],
        activeLines: [7, 8],
        explanation: `Shift arr[${j}] (${currentVal}) rightward into arr[${j + 1}] and decrement j to ${j - 1}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'swap',
          valueNorm: normalizeValue(currentVal, minVal, range),
        },
      });

      j--;
    }

    arr[j + 1] = key;
    arrayAccesses++;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        pivotValue: key,
        auxiliaryValues: [key],
        auxiliaryLabel: 'Inserted Key (arr[j + 1] = key)',
      },
      highlights: buildPrefixHighlights(i, {
        [j + 1]: 'found',
      }),
      pointers: [
        { id: 'insert', label: 'j+1', index: j + 1, tone: 'found' },
        { id: 'i', label: 'i', index: i, tone: 'sorted' },
      ],
      activeLines: [11],
      explanation: `Insert lifted key (${key}) into index ${j + 1}. Prefix [0..${i}] is now sorted.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'found',
        valueNorm: normalizeValue(key, minVal, range),
      },
    });
  }

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: buildPrefixHighlights(length - 1),
    activeLines: [13],
    explanation: `Insertion Sort complete across ${length} elements (${comparisons} comparisons, ${swaps} shifts).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const insertionSortDefinition: AlgorithmDefinition<InsertionSortInput, ArrayBarPayload> = {
  id: 'S02',
  slug: 'insertion-sort',
  name: 'Insertion Sort',
  category: 'sorting',
  subcategory: 'Comparison Sorts',
  source: 'repo',
  repoPath: 'Sort-Algorithms/Insertion-Sort.js',
  stageType: 'array-bars',
  summary:
    'Lifts each key element and shifts larger sorted prefix items right until its ordered slot opens.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
  },
  code: INSERTION_SORT_CODE,
  defaultInput: REPO_DEFAULT_ARRAY,
  presets: [
    {
      id: 'repo-default',
      label: 'Repo Default (13 items)',
      description: 'Exact array from Sort-Algorithms/Insertion-Sort.js.',
      data: REPO_DEFAULT_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact (7 items)',
      description: 'Short array highlighting key lift and rightward shifts.',
      data: [29, 10, 14, 37, 13, 8, 22],
    },
    {
      id: 'nearly-sorted',
      label: 'Nearly Sorted (Best O(n))',
      description: 'Minimal shifts demonstrating linear-time adaptive behavior.',
      data: [4, 9, 15, 21, 18, 28, 35, 42],
    },
    {
      id: 'reversed',
      label: 'Reverse Sorted (Worst O(n²))',
      description: 'Every lifted key shifts all preceding sorted elements rightward.',
      data: [68, 54, 43, 31, 22, 14, 5],
    },
  ],
  parseCustomInput: (raw: string): InsertionSortInput | null => {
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
  createRandomInput: (): InsertionSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 92) + 5),
  generateSteps: generateInsertionSortSteps,
};
