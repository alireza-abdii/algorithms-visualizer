import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type RadixSortInput = readonly number[];

const RADIX_SORT_CODE = [
  'const getMax = (arr) => Math.max(...arr);',
  '',
  'const countingSortByDigit = (arr, place) => {',
  '  const n = arr.length;',
  '  const output = Array(n).fill(0);',
  '  const count = Array(10).fill(0);',
  '',
  '  for (let i = 0; i < n; i++) {',
  '    const digit = Math.floor(arr[i] / place) % 10;',
  '    count[digit]++;',
  '  }',
  '',
  '  for (let i = 1; i < 10; i++) {',
  '    count[i] += count[i - 1];',
  '  }',
  '',
  '  for (let i = n - 1; i >= 0; i--) {',
  '    const digit = Math.floor(arr[i] / place) % 10;',
  '    output[count[digit] - 1] = arr[i];',
  '    count[digit]--;',
  '  }',
  '',
  '  for (let i = 0; i < n; i++) {',
  '    arr[i] = output[i];',
  '  }',
  '};',
  '',
  'const radixSort = (arr) => {',
  '  const max = getMax(arr);',
  '  let place = 1;',
  '',
  '  while (Math.floor(max / place) > 0) {',
  '    countingSortByDigit(arr, place);',
  '    place *= 10;',
  '  }',
  '',
  '  return arr;',
  '};',
].join('\n');

const REPO_DEFAULT_ARRAY: RadixSortInput = [170, 45, 75, 90, 802, 24, 2, 66];

function normalizeValue(val: number, maxVal: number): number {
  if (maxVal <= 0) {
    return 0.5;
  }
  return val / maxVal;
}

function getPlaceLabel(place: number): string {
  if (place === 1) return '1s';
  if (place === 10) return '10s';
  if (place === 100) return '100s';
  return `${place}s`;
}

function buildDigitLabels(arr: readonly number[], place: number): readonly string[] {
  return arr.map((val) => {
    const digit = Math.floor(val / place) % 10;
    return `${val} (${digit})`;
  });
}

function buildDigitBuckets(
  digitLists: readonly (readonly number[])[]
): readonly { label: string; items: readonly (number | string)[] }[] {
  return digitLists.map((items, digit) => ({
    label: `d=${digit}`,
    items: [...items],
  }));
}

export function generateRadixSortSteps(
  input: RadixSortInput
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
        activeLines: [37],
        explanation: 'Array is empty; nothing to sort.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const max = Math.max(...arr);
  let swaps = 0;
  let arrayAccesses = n;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: {},
    activeLines: [29, 30],
    explanation: `Initialize LSD Radix Sort: max = ${max}, start from least-significant digit place = 1 (1s).`,
    metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
  });

  if (n === 1) {
    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: { 0: 'sorted' },
      activeLines: [37],
      explanation: 'Single-element array is already sorted.',
      metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  let place = 1;
  let pass = 0;

  while (Math.floor(max / place) > 0) {
    pass++;
    const placeLabel = getPlaceLabel(place);
    const output = Array<number>(n).fill(0);
    const count = Array<number>(10).fill(0);
    const digitBuckets: number[][] = Array.from({ length: 10 }, () => []);

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        labels: buildDigitLabels(arr, place),
        auxiliaryValues: [...count],
        auxiliaryLabel: `Pass ${pass} (${placeLabel} place) · count[0..9]`,
        buckets: buildDigitBuckets(digitBuckets),
      },
      highlights: {},
      activeLines: [32, 33, 3, 5, 6],
      explanation: `Pass ${pass} (${placeLabel} digit, place = ${place}): allocate count[0..9] and output[0..${n - 1}].`,
      metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
    });

    // Distribute into 0..9 digit buckets and tally count[digit]
    for (let i = 0; i < n; i++) {
      const val = arr[i];
      if (val === undefined) {
        continue;
      }
      const digit = Math.floor(val / place) % 10;
      count[digit] = (count[digit] ?? 0) + 1;
      digitBuckets[digit]?.push(val);
      arrayAccesses += 2;
      swaps++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          labels: buildDigitLabels(arr, place),
          auxiliaryValues: [...count],
          auxiliaryLabel: `Pass ${pass} (${placeLabel} place) · count[0..9]`,
          buckets: buildDigitBuckets(digitBuckets),
        },
        highlights: { [i]: 'active' },
        pointers: [{ id: 'i', label: 'i', index: i, tone: 'active' }],
        activeLines: [8, 9, 10],
        explanation: `Inspect arr[${i}] = ${val}: ${placeLabel} digit is ${digit} -> increment count[${digit}] to ${count[digit]}.`,
        metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'compare',
          valueNorm: digit / 9,
        },
      });
    }

    // Prefix sums across count[0..9]
    for (let d = 1; d < 10; d++) {
      count[d] = (count[d] ?? 0) + (count[d - 1] ?? 0);
      arrayAccesses += 2;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        labels: buildDigitLabels(arr, place),
        auxiliaryValues: [...count],
        auxiliaryLabel: `Prefix Sums count[0..9] (${placeLabel} place)`,
        buckets: buildDigitBuckets(digitBuckets),
      },
      highlights: {},
      activeLines: [13, 14],
      explanation: `Compute cumulative prefix sums in count[0..9] to determine stable output indices for the ${placeLabel} digit.`,
      metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
    });

    // Reverse stable placement into output[]
    for (let i = n - 1; i >= 0; i--) {
      const val = arr[i];
      if (val === undefined) {
        continue;
      }
      const digit = Math.floor(val / place) % 10;
      const slot = (count[digit] ?? 1) - 1;
      output[slot] = val;
      count[digit] = slot;
      arrayAccesses += 4;
      swaps++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          labels: buildDigitLabels(arr, place),
          auxiliaryValues: [...output],
          auxiliaryLabel: `Stable Output Buffer (${placeLabel} place -> slot ${slot})`,
          buckets: buildDigitBuckets(digitBuckets),
        },
        highlights: { [i]: 'swap' },
        pointers: [{ id: 'i', label: 'i', index: i, tone: 'swap' }],
        activeLines: [17, 18, 19, 20],
        explanation: `Reverse stable placement: arr[${i}] = ${val} (digit ${digit}) moves to output[${slot}].`,
        metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'swap',
          valueNorm: normalizeValue(val, max),
        },
      });
    }

    for (let i = 0; i < n; i++) {
      const nextVal = output[i];
      if (nextVal !== undefined) {
        arr[i] = nextVal;
        arrayAccesses++;
      }
    }

    const passHighlights: Record<number, SemanticVizState> = {};
    for (let i = 0; i < n; i++) {
      passHighlights[i] = 'found';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        labels: buildDigitLabels(arr, place),
        auxiliaryValues: [...output],
        auxiliaryLabel: `Array Collected After ${placeLabel} Digit Pass`,
      },
      highlights: passHighlights,
      activeLines: [23, 24, 34],
      explanation: `Copy output[] back into arr[] after ${placeLabel} digit pass: [${arr.join(', ')}]. Advance place = ${
        place * 10
      }.`,
      metrics: createMetricSnapshot({ swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'found',
        valueNorm: normalizeValue(arr[n - 1] ?? 0, max),
      },
    });

    place *= 10;
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let i = 0; i < n; i++) {
    finalHighlights[i] = 'sorted';
  }

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: finalHighlights,
    activeLines: [37],
    explanation: `LSD Radix Sort complete in ${pass} digit pass${pass === 1 ? '' : 'es'} (0 element comparisons).`,
    metrics: createMetricSnapshot({ comparisons: 0, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const radixSortDefinition: AlgorithmDefinition<RadixSortInput, ArrayBarPayload> = {
  id: 'S08',
  slug: 'radix-sort',
  name: 'LSD Radix Sort',
  category: 'sorting',
  subcategory: 'Non-Comparison Sorts',
  source: 'repo',
  repoPath: 'Sort-Algorithms/Radix-Sort.js',
  stageType: 'array-bars',
  summary:
    'Sorts integers digit-by-digit from least significant to most significant place using stable base-10 counting buckets.',
  complexity: {
    timeBest: 'O(d(n + b))',
    timeAverage: 'O(d(n + b))',
    timeWorst: 'O(d(n + b))',
    space: 'O(n + b)',
  },
  code: RADIX_SORT_CODE,
  defaultInput: REPO_DEFAULT_ARRAY,
  presets: [
    {
      id: 'repo-default',
      label: 'Repo Default (8 items)',
      description:
        'Exact array from Sort-Algorithms/Radix-Sort.js across 1s, 10s, and 100s places.',
      data: REPO_DEFAULT_ARRAY,
    },
    {
      id: 'three-digits',
      label: 'CLRS 3-Digit Mix',
      description: 'Classic 3-digit numbers demonstrating stable multi-pass collection.',
      data: [329, 457, 657, 839, 436, 720, 355],
    },
    {
      id: 'two-digits',
      label: 'Compact 2-Digit',
      description: 'Fast 2-pass sort across 1s and 10s places.',
      data: [53, 89, 15, 36, 62, 23, 41, 12],
    },
    {
      id: 'powers-and-zeros',
      label: 'Zero-Padded Values',
      description: 'Mix of 1-, 2-, and 3-digit integers routed heavily through bucket d=0.',
      data: [5, 505, 50, 100, 10, 1, 200],
    },
  ],
  parseCustomInput: (raw: string): RadixSortInput | null => {
    const nums = raw
      .split(/[,\s]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)
      .map((token) => Number(token));

    if (
      nums.length < 2 ||
      nums.length > 20 ||
      nums.some((num) => !Number.isInteger(num) || num < 0 || num > 9999)
    ) {
      return null;
    }
    return nums;
  },
  createRandomInput: (): RadixSortInput =>
    Array.from({ length: 8 }, () => Math.floor(Math.random() * 950) + 1),
  generateSteps: generateRadixSortSteps,
};
