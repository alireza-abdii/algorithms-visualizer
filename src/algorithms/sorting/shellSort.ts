import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type ShellSortInput = readonly number[];

const SHELL_SORT_CODE = [
  'const shellSort = (arr) => {',
  '  const n = arr.length;',
  '',
  '  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {',
  '    for (let i = gap; i < n; i++) {',
  '      const temp = arr[i];',
  '      let j = i;',
  '',
  '      while (j >= gap && arr[j - gap] > temp) {',
  '        arr[j] = arr[j - gap];',
  '        j -= gap;',
  '      }',
  '',
  '      arr[j] = temp;',
  '    }',
  '  }',
  '',
  '  return arr;',
  '};',
].join('\n');

const STANDARD_ARRAY: ShellSortInput = [35, 12, 43, 8, 51, 27, 19, 64, 4, 29];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

export function generateShellSortSteps(
  input: ShellSortInput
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
        activeLines: [18],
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
    explanation: `Initialize Shell Sort over ${n} elements starting with gap = Math.floor(${n} / 2) = ${Math.floor(
      n / 2
    )}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (n === 1) {
    steps.push({
      id: stepId++,
      payload: { kind: 'array-bars', values: [...arr] },
      highlights: { 0: 'sorted' },
      activeLines: [18],
      explanation: 'Single-element array is already sorted.',
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  for (let gap = Math.floor(n / 2); gap > 0; gap = Math.floor(gap / 2)) {
    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: [...arr],
        gap,
      },
      highlights: {},
      activeLines: [4],
      explanation: `Begin gap = ${gap} pass: gapped insertion sort across ${gap} interleaved subarrays.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    });

    for (let i = gap; i < n; i++) {
      const temp = arr[i];
      if (temp === undefined) {
        continue;
      }
      let j = i;
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          gap,
          pivotValue: temp,
          auxiliaryValues: [temp],
          auxiliaryLabel: `Lifted Element (temp = arr[${i}])`,
        },
        highlights: {
          [i]: 'pivot',
        },
        pointers: [
          { id: 'i', label: 'i', index: i, tone: 'pivot' },
          ...(j - gap >= 0
            ? [{ id: 'prev', label: 'j-gap', index: j - gap, tone: 'active' as const }]
            : []),
        ],
        activeLines: [5, 6, 7],
        explanation: `Lift temp = arr[${i}] (${temp}) within gap-${gap} subarray (offset ${i % gap}).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'compare',
          valueNorm: normalizeValue(temp, minVal, range),
        },
      });

      while (j >= gap) {
        const leftIdx = j - gap;
        const leftVal = arr[leftIdx];
        if (leftVal === undefined) {
          break;
        }

        comparisons++;
        arrayAccesses++;
        const shouldShift = leftVal > temp;

        steps.push({
          id: stepId++,
          payload: {
            kind: 'array-bars',
            values: [...arr],
            gap,
            pivotValue: temp,
            auxiliaryValues: [temp],
            auxiliaryLabel: `Lifted Element (temp = ${temp})`,
          },
          highlights: {
            [leftIdx]: 'compare',
            [j]: 'compare',
          },
          pointers: [
            { id: 'left', label: 'j-gap', index: leftIdx, tone: 'compare' },
            { id: 'j', label: 'j', index: j, tone: 'compare' },
          ],
          activeLines: [9],
          explanation: shouldShift
            ? `Compare arr[${leftIdx}] (${leftVal}) > temp (${temp}): shift ${leftVal} right by gap ${gap} to index ${j}.`
            : `Compare arr[${leftIdx}] (${leftVal}) > temp (${temp}): false — place temp (${temp}) at index ${j}.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: 'compare',
            valueNorm: normalizeValue(leftVal, minVal, range),
          },
        });

        if (!shouldShift) {
          break;
        }

        arr[j] = leftVal;
        swaps++;
        arrayAccesses += 2;

        steps.push({
          id: stepId++,
          payload: {
            kind: 'array-bars',
            values: [...arr],
            gap,
            pivotValue: temp,
            auxiliaryValues: [temp],
            auxiliaryLabel: `Lifted Element (temp = ${temp})`,
          },
          highlights: {
            [leftIdx]: 'swap',
            [j]: 'swap',
          },
          pointers: [
            { id: 'left', label: 'j-gap', index: leftIdx, tone: 'swap' },
            { id: 'j', label: 'j', index: j, tone: 'swap' },
          ],
          activeLines: [10, 11],
          explanation: `Shift arr[${leftIdx}] (${leftVal}) to arr[${j}] and step j backward by ${gap} to ${
            j - gap
          }.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: 'swap',
            valueNorm: normalizeValue(leftVal, minVal, range),
          },
        });

        j -= gap;
      }

      arr[j] = temp;
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: [...arr],
          gap,
          pivotValue: temp,
          auxiliaryValues: [temp],
          auxiliaryLabel: `Inserted temp at arr[${j}]`,
        },
        highlights: {
          [j]: 'found',
        },
        pointers: [{ id: 'j', label: 'j', index: j, tone: 'found' }],
        activeLines: [14],
        explanation: `Insert temp (${temp}) at index ${j} for current gap = ${gap}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: 'found',
          valueNorm: normalizeValue(temp, minVal, range),
        },
      });
    }
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < n; idx++) {
    finalHighlights[idx] = 'sorted';
  }

  steps.push({
    id: stepId++,
    payload: { kind: 'array-bars', values: [...arr] },
    highlights: finalHighlights,
    activeLines: [18],
    explanation: `Shell Sort complete across ${n} elements (${comparisons} comparisons, ${swaps} gapped shifts).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const shellSortDefinition: AlgorithmDefinition<ShellSortInput, ArrayBarPayload> = {
  id: 'S09',
  slug: 'shell-sort',
  name: 'Shell Sort',
  category: 'sorting',
  subcategory: 'Gap-Stride Sorts',
  source: 'added',
  stageType: 'array-bars',
  summary:
    'Generalizes insertion sort across shrinking h-gaps so distant out-of-place elements move rapidly toward their destinations.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n^1.25)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
  },
  code: SHELL_SORT_CODE,
  defaultInput: STANDARD_ARRAY,
  presets: [
    {
      id: 'standard',
      label: 'Standard (10 items)',
      description: 'Runs gap = 5 -> 2 -> 1 passes with clear long-range hops.',
      data: STANDARD_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact (8 items)',
      description: 'Classic 8-element example with gap = 4 -> 2 -> 1.',
      data: [23, 12, 1, 8, 34, 54, 2, 3],
    },
    {
      id: 'nearly-sorted',
      label: 'Nearly Sorted',
      description: 'Demonstrates fast convergence on nearly ordered data.',
      data: [6, 12, 18, 29, 24, 38, 44, 51],
    },
    {
      id: 'reversed',
      label: 'Reverse Sorted (8 items)',
      description: 'Shows large early gap swaps slashing final gap=1 shifts.',
      data: [80, 68, 57, 45, 34, 23, 12, 4],
    },
  ],
  parseCustomInput: (raw: string): ShellSortInput | null => {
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
  createRandomInput: (): ShellSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 88) + 4),
  generateSteps: generateShellSortSteps,
};
