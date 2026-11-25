import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type SelectionSortInput = readonly number[];

const SELECTION_SORT_CODE = [
  'const selectionSort = (arr) => {',
  '  for (let i = 0; i < arr.length - 1; i++) {',
  '    let minIdx = i;',
  '',
  '    for (let j = i + 1; j < arr.length; j++) {',
  '      if (arr[j] < arr[minIdx]) {',
  '        minIdx = j;',
  '      }',
  '    }',
  '',
  '    if (minIdx !== i) {',
  '      [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];',
  '    }',
  '  }',
  '  return arr;',
  '};',
].join('\n');

const STANDARD_ARRAY: SelectionSortInput = [29, 10, 14, 37, 13, 8, 42, 19, 5, 31];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

function buildPrefixHighlights(
  sortedBefore: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < sortedBefore; idx++) {
    highlights[idx] = 'sorted';
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateSelectionSortSteps(
  input: SelectionSortInput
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
        activeLines: [15],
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
    activeLines: [2],
    explanation: `Initialize Selection Sort over ${length} elements.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (length === 1) {
    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: { 0: 'sorted' },
      activeLines: [15],
      explanation: 'Single-element array is already sorted.',
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  for (let i = 0; i < length - 1; i++) {
    let minIdx = i;
    const startVal = arr[i];
    if (startVal === undefined) {
      continue;
    }

    arrayAccesses++;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        pivotValue: startVal,
      },
      highlights: buildPrefixHighlights(i, {
        [i]: 'pivot',
      }),
      pointers: [
        { id: 'i', label: 'i', index: i, tone: 'active' },
        { id: 'min', label: 'min', index: minIdx, tone: 'pivot' },
      ],
      activeLines: [2, 3],
      explanation: `Pass ${i + 1}: assume minIdx = ${i} (${startVal}) and scan suffix [${i + 1}..${length - 1}].`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    });

    for (let j = i + 1; j < length; j++) {
      const candidateVal = arr[j];
      const currentMinVal = arr[minIdx];
      if (candidateVal === undefined || currentMinVal === undefined) {
        continue;
      }

      comparisons++;
      arrayAccesses += 2;

      const isSmaller = candidateVal < currentMinVal;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          pivotValue: currentMinVal,
        },
        highlights: buildPrefixHighlights(i, {
          [i]: 'active',
          [minIdx]: 'pivot',
          [j]: 'compare',
        }),
        pointers: [
          { id: 'i', label: 'i', index: i, tone: 'active' },
          { id: 'min', label: 'min', index: minIdx, tone: 'pivot' },
          { id: 'j', label: 'j', index: j, tone: 'compare' },
        ],
        activeLines: [5, 6],
        explanation: `Compare arr[${j}] (${candidateVal}) < arr[${minIdx}] (${currentMinVal}): ${
          isSmaller ? 'new minimum discovered.' : 'keep current minimum.'
        }`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'compare',
          valueNorm: normalizeValue(candidateVal, minVal, range),
        },
      });

      if (isSmaller) {
        minIdx = j;
        steps.push({
          id: stepId++,
          payload: {
            kind: 'array-bars',
            values: [...arr],
            pivotValue: candidateVal,
          },
          highlights: buildPrefixHighlights(i, {
            [i]: 'active',
            [minIdx]: 'found',
          }),
          pointers: [
            { id: 'i', label: 'i', index: i, tone: 'active' },
            { id: 'min', label: 'min', index: minIdx, tone: 'found' },
          ],
          activeLines: [7],
          explanation: `Update minIdx = ${minIdx} (${candidateVal}) as the smallest unsorted element seen so far.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: 'found',
            valueNorm: normalizeValue(candidateVal, minVal, range),
          },
        });
      }
    }

    const finalMinVal = arr[minIdx];
    const slotVal = arr[i];
    if (minIdx !== i && finalMinVal !== undefined && slotVal !== undefined) {
      arr[i] = finalMinVal;
      arr[minIdx] = slotVal;
      swaps++;
      arrayAccesses += 4;

      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildPrefixHighlights(i, {
          [i]: 'swap',
          [minIdx]: 'swap',
        }),
        pointers: [
          { id: 'i', label: 'i', index: i, tone: 'swap' },
          { id: 'min', label: 'min', index: minIdx, tone: 'swap' },
        ],
        activeLines: [11, 12],
        explanation: `Swap minimum arr[${minIdx}] (${finalMinVal}) into sorted position i = ${i} (replacing ${slotVal}).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'swap',
          valueNorm: normalizeValue(finalMinVal, minVal, range),
        },
      });
    } else {
      steps.push({
        id: stepId++,
        payload: { kind: 'array-bars', values: [...arr] },
        highlights: buildPrefixHighlights(i + 1),
        pointers: [{ id: 'i', label: 'i', index: i, tone: 'sorted' }],
        activeLines: [11],
        explanation: `arr[${i}] (${slotVal}) is already the minimum; no swap needed.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      });
    }
  }

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: buildPrefixHighlights(length),
    activeLines: [15],
    explanation: `Selection Sort complete across ${length} elements (${comparisons} comparisons, ${swaps} swaps).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const selectionSortDefinition: AlgorithmDefinition<SelectionSortInput, ArrayBarPayload> = {
  id: 'S03',
  slug: 'selection-sort',
  name: 'Selection Sort',
  category: 'sorting',
  subcategory: 'Comparison Sorts',
  source: 'added',
  stageType: 'array-bars',
  summary:
    'Scans the unsorted suffix to find the minimum element and swaps it into the growing sorted prefix.',
  complexity: {
    timeBest: 'O(n²)',
    timeAverage: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
  },
  code: SELECTION_SORT_CODE,
  defaultInput: STANDARD_ARRAY,
  presets: [
    {
      id: 'standard',
      label: 'Standard (10 items)',
      description: 'Balanced unsorted array showcasing minimum pointer updates.',
      data: STANDARD_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact (7 items)',
      description: 'Short sequence for stepping through every suffix scan.',
      data: [64, 25, 12, 22, 11, 38, 19],
    },
    {
      id: 'already-sorted',
      label: 'Already Sorted (0 Swaps)',
      description: 'Performs O(n²) comparisons with zero swaps.',
      data: [7, 14, 21, 28, 35, 42, 49],
    },
    {
      id: 'reversed',
      label: 'Reverse Sorted',
      description: 'Descending values requiring at most n - 1 swaps.',
      data: [70, 58, 46, 34, 22, 12, 4],
    },
  ],
  parseCustomInput: (raw: string): SelectionSortInput | null => {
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
  createRandomInput: (): SelectionSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 92) + 5),
  generateSteps: generateSelectionSortSteps,
};
