import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type CountingSortInput = readonly number[];

const COUNTING_SORT_CODE = [
  'const countingSort = (arr) => {',
  '  const max = Math.max(...arr);',
  '  const count = Array(max + 1).fill(0);',
  '  const output = Array(arr.length).fill(0);',
  '',
  '  for (let i = 0; i < arr.length; i++) {',
  '    count[arr[i]]++;',
  '  }',
  '',
  '  for (let i = 1; i <= max; i++) {',
  '    count[i] += count[i - 1];',
  '  }',
  '',
  '  for (let i = arr.length - 1; i >= 0; i--) {',
  '    output[count[arr[i]] - 1] = arr[i];',
  '    count[arr[i]]--;',
  '  }',
  '',
  '  return output;',
  '};',
].join('\n');

const STANDARD_ARRAY: CountingSortInput = [4, 2, 2, 8, 3, 3, 1, 6, 4];

function normalizeValue(val: number, maxVal: number): number {
  if (maxVal <= 0) {
    return 0.5;
  }
  return val / maxVal;
}

function formatBuckets(count: readonly number[]) {
  return count.map((freq, val) => ({
    label: `v=${val}`,
    items: [freq],
  }));
}

export function generateCountingSortSteps(
  input: CountingSortInput
): readonly VisualizationStep<ArrayBarPayload>[] {
  const arr = [...input];
  const n = arr.length;
  const steps: VisualizationStep<ArrayBarPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'array-bars', values: [] },
        highlights: {},
        activeLines: [19],
        explanation: 'Array is empty; nothing to sort.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const maxVal = Math.max(...arr);
  const count = Array<number>(maxVal + 1).fill(0);
  const output = Array<number>(n).fill(0);

  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: [...arr],
      auxiliaryValues: [...output],
      auxiliaryLabel: 'Output Buffer (output[])',
      buckets: formatBuckets(count),
    },
    highlights: {},
    activeLines: [2, 3, 4],
    explanation: `Initialize Counting Sort: max = ${maxVal}, allocate count[0..${maxVal}] and output[0..${n - 1}] filled with 0.`,
    metrics: createMetricSnapshot({ steps: stepId, arrayAccesses: n }),
  });

  // Phase 1: Frequency tally
  for (let i = 0; i < n; i++) {
    const val = arr[i];
    if (val === undefined) {
      continue;
    }
    count[val] = (count[val] ?? 0) + 1;
    arrayAccesses += 2;
    swaps++;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...output],
        auxiliaryLabel: 'Output Buffer (output[])',
        buckets: formatBuckets(count),
      },
      highlights: { [i]: 'active' },
      pointers: [{ id: 'i', label: 'i', index: i, tone: 'active' }],
      activeLines: [6, 7],
      explanation: `Tally Phase: read arr[${i}] = ${val} and increment count[${val}] to ${count[val]}.`,
      metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'compare',
        valueNorm: normalizeValue(val, maxVal),
      },
    });
  }

  // Phase 2: Cumulative prefix sums
  for (let v = 1; v <= maxVal; v++) {
    const prev = count[v - 1] ?? 0;
    const curr = count[v] ?? 0;
    count[v] = curr + prev;
    arrayAccesses += 2;
    swaps++;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...output],
        auxiliaryLabel: `Prefix Sum Phase: count[${v}] = ${curr} + ${prev} = ${count[v]}`,
        buckets: formatBuckets(count),
      },
      highlights: {},
      activeLines: [10, 11],
      explanation: `Prefix Sum: count[${v}] += count[${v - 1}] -> ${count[v]} elements are <= ${v}.`,
      metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'compare',
        valueNorm: normalizeValue(v, maxVal),
      },
    });
  }

  // Phase 3: Reverse stable placement into output[]
  const placedHighlights: Record<number, SemanticVizState> = {};
  for (let i = n - 1; i >= 0; i--) {
    const val = arr[i];
    if (val === undefined) {
      continue;
    }

    const slot = (count[val] ?? 1) - 1;
    output[slot] = val;
    count[val] = slot;
    placedHighlights[i] = 'eliminated';
    swaps++;
    arrayAccesses += 4;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        auxiliaryValues: [...output],
        auxiliaryLabel: `Stable Placement -> output[${slot}] = ${val}`,
        buckets: formatBuckets(count),
      },
      highlights: { ...placedHighlights, [i]: 'swap' },
      pointers: [{ id: 'i', label: 'i', index: i, tone: 'swap' }],
      activeLines: [14, 15, 16],
      explanation: `Reverse scan i = ${i}: place arr[${i}] (${val}) stably at output[${slot}] and decrement count[${val}] to ${slot}.`,
      metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'swap',
        valueNorm: normalizeValue(val, maxVal),
      },
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < n; idx++) {
    finalHighlights[idx] = 'sorted';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: [...output],
      auxiliaryValues: [...output],
      auxiliaryLabel: 'Final Sorted Output',
      buckets: formatBuckets(count),
    },
    highlights: finalHighlights,
    activeLines: [19],
    explanation: `Counting Sort complete in linear O(n + k) time (${n} elements, k = ${maxVal + 1}, 0 element comparisons).`,
    metrics: createMetricSnapshot({ comparisons: 0, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const countingSortDefinition: AlgorithmDefinition<CountingSortInput, ArrayBarPayload> = {
  id: 'S07',
  slug: 'counting-sort',
  name: 'Counting Sort',
  category: 'sorting',
  subcategory: 'Non-Comparison Sorts',
  source: 'added',
  stageType: 'array-bars',
  summary:
    'Tallies value frequencies and cumulative prefix sums to place non-negative integers stably in linear O(n + k) time.',
  complexity: {
    timeBest: 'O(n + k)',
    timeAverage: 'O(n + k)',
    timeWorst: 'O(n + k)',
    space: 'O(n + k)',
  },
  code: COUNTING_SORT_CODE,
  defaultInput: STANDARD_ARRAY,
  presets: [
    {
      id: 'standard',
      label: 'Standard (9 items)',
      description: 'Classic small-range integers with duplicates showing stable placement.',
      data: STANDARD_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact (7 items)',
      description: 'Quick 0..5 range for stepping through every prefix sum.',
      data: [3, 1, 4, 1, 5, 0, 2],
    },
    {
      id: 'many-duplicates',
      label: 'Heavy Duplicates',
      description: 'Demonstrates O(n + k) stability when keys repeat frequently.',
      data: [5, 2, 5, 1, 2, 5, 1, 0, 2],
    },
    {
      id: 'sparse-range',
      label: 'Sparse Keys (0..9)',
      description: 'Shows zero-frequency buckets skipped cleanly in prefix sums.',
      data: [9, 1, 7, 3, 9, 0, 4],
    },
  ],
  parseCustomInput: (raw: string): CountingSortInput | null => {
    const nums = raw
      .split(/[,\s]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)
      .map((token) => Number(token));

    if (
      nums.length < 2 ||
      nums.length > 20 ||
      nums.some((num) => !Number.isInteger(num) || num < 0 || num > 15)
    ) {
      return null;
    }
    return nums;
  },
  createRandomInput: (): CountingSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)),
  generateSteps: generateCountingSortSteps,
};
