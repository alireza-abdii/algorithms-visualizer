import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface ArraySearchInput {
  values: readonly number[];
  target: number;
}

const LINEAR_SEARCH_CODE = [
  'const linearSearch = (arr, target) => {',
  '  for (let i = 0; i < arr.length; i++) {',
  '    if (arr[i] === target) {',
  '      return i;',
  '    }',
  '  }',
  '  return -1;',
  '};',
].join('\n');

const DEFAULT_INPUT: ArraySearchInput = {
  values: [18, 7, 42, 13, 55, 23, 9, 31, 64, 15],
  target: 23,
};

function buildPrefixEliminated(
  upToExclusive: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < upToExclusive; idx++) {
    highlights[idx] = 'eliminated';
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateLinearSearchSteps(
  input: ArraySearchInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const values = [...input.values];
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
        activeLines: [7],
        explanation: `Array is empty; target ${target} cannot be found (return -1).`,
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      annotations: { checked: 0, status: 'scanning' },
    },
    highlights: {},
    pointers: [{ id: 'i', label: 'i', index: 0, tone: 'active' }],
    activeLines: [1, 2],
    explanation: `Start Linear Search for target = ${target} from index 0 across ${n} elements.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const val = values[i];
    if (val === undefined) {
      continue;
    }

    comparisons++;
    arrayAccesses++;
    const matched = val === target;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        annotations: {
          i,
          checked: comparisons,
          status: matched ? 'match' : 'mismatch',
        },
      },
      highlights: buildPrefixEliminated(i, {
        [i]: matched ? 'found' : 'compare',
      }),
      pointers: [{ id: 'i', label: 'i', index: i, tone: matched ? 'found' : 'compare' }],
      activeLines: [2, 3],
      explanation: matched
        ? `Compare arr[${i}] (${val}) === target (${target}): match found!`
        : `Compare arr[${i}] (${val}) === target (${target}): not equal — advance i to ${i + 1}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: matched ? 'found' : 'compare',
        valueNorm: n > 1 ? i / (n - 1) : 0.5,
      },
    });

    if (matched) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          annotations: { foundAt: i, checked: comparisons },
        },
        highlights: buildPrefixEliminated(i, { [i]: 'found' }),
        pointers: [{ id: 'found', label: 'found', index: i, tone: 'found' }],
        activeLines: [4],
        explanation: `Return index ${i} (${comparisons} comparison${comparisons === 1 ? '' : 's'}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return steps;
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      annotations: { result: -1, checked: comparisons },
    },
    highlights: buildPrefixEliminated(n),
    activeLines: [7],
    explanation: `Target ${target} was not found after scanning all ${n} elements; return -1.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 0.2 },
  });

  return steps;
}

export function parseArraySearchCustomInput(raw: string): ArraySearchInput | null {
  const parts = raw.split('|');
  const rawValues = parts[0] ?? '';
  const nums = rawValues
    .split(/[,\s]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0)
    .map((token) => Number(token));

  if (nums.length < 2 || nums.length > 20 || nums.some((n) => !Number.isFinite(n))) {
    return null;
  }

  if (parts[1] !== undefined) {
    const parsedTarget = Number(parts[1].trim());
    if (!Number.isFinite(parsedTarget)) {
      return null;
    }
    return { values: nums, target: parsedTarget };
  }

  const fallbackTarget = nums[Math.floor(nums.length / 2)] ?? nums[0] ?? 0;
  return { values: nums, target: fallbackTarget };
}

export const linearSearchDefinition: AlgorithmDefinition<ArraySearchInput, MemoryCellPayload> = {
  id: 'A01',
  slug: 'linear-search',
  name: 'Linear Search',
  category: 'searching',
  subcategory: '1D Array Search',
  source: 'added',
  stageType: 'memory-cells',
  summary:
    'Sequentially inspects each array slot from index 0 until the target matches or the list ends.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(1)',
  },
  code: LINEAR_SEARCH_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'middle-hit',
      label: 'Unsorted Hit (Target 23)',
      description: 'Target sits mid-array at index 5 in an unsorted sequence.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'best-case',
      label: 'First Element Hit (O(1))',
      description: 'Target matches at index 0 in a single comparison.',
      data: { values: [23, 14, 9, 41, 6, 33, 50], target: 23 },
    },
    {
      id: 'tail-hit',
      label: 'Last Element Hit (O(n))',
      description: 'Requires scanning the entire array until the final index.',
      data: { values: [11, 27, 4, 38, 19, 45, 72, 99], target: 99 },
    },
    {
      id: 'not-found',
      label: 'Target Missing (-1)',
      description: 'Exhausts every element and returns -1.',
      data: { values: [12, 24, 34, 23, 55, 7, 65], target: 40 },
    },
  ],
  parseCustomInput: parseArraySearchCustomInput,
  createRandomInput: (): ArraySearchInput => {
    const values = Array.from({ length: 9 }, () => Math.floor(Math.random() * 88) + 4);
    const pickExisting = Math.random() < 0.78;
    const target = pickExisting
      ? values[Math.floor(Math.random() * values.length)] ?? 0
      : 97;
    return { values, target };
  },
  generateSteps: generateLinearSearchSteps,
};
