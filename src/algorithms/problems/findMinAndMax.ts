import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  InputPreset,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type FindMinMaxInput = readonly number[];

const FIND_MIN_MAX_CODE = [
  'const findMinMax = (nums) => {',
  '  if (nums.length === 0) return { min: null, max: null };',
  '  let min = nums[0];',
  '  let max = nums[0];',
  '  for (let i = 0; i < nums.length; i++) {',
  '    if (nums[i] < min) min = nums[i];',
  '    if (nums[i] > max) max = nums[i];',
  '  }',
  '  return { min, max };',
  '};',
].join('\n');

const REPO_SAMPLE: FindMinMaxInput = [3, 7, 1, 9, -5, 10, 0];

const PRESETS: readonly InputPreset<FindMinMaxInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (Mixed Signed · min=-5, max=10)',
    description: 'Exact array [3, 7, 1, 9, -5, 10, 0] from Find-Min-and-Max-in-Array.js.',
    data: REPO_SAMPLE,
  },
  {
    id: 'descending',
    label: 'Descending Sequence ([25, 18, 12, 6, 2, -4])',
    description: 'Updates minimum record on every element while holding initial maximum 25.',
    data: [25, 18, 12, 6, 2, -4],
  },
  {
    id: 'all-negative',
    label: 'All Negative ([-12, -4, -19, -2, -9])',
    description: 'Confirms negative baseline support where max = -2 and min = -19.',
    data: [-12, -4, -19, -2, -9],
  },
];

export function parseFindMinMaxInput(raw: string): FindMinMaxInput | null {
  const values = raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (values.length < 1 || values.length > 18 || values.some((v) => !Number.isFinite(v))) {
    return null;
  }
  return values;
}

export function createRandomFindMinMaxInput(): FindMinMaxInput {
  return Array.from({ length: 8 }, () => Math.floor(Math.random() * 31) - 10);
}

export function generateFindMinMaxSteps(
  input: FindMinMaxInput
): readonly VisualizationStep<ArrayBarPayload>[] {
  const nums = [...input];
  const n = nums.length;
  const steps: VisualizationStep<ArrayBarPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'array-bars', values: [] },
        highlights: {},
        activeLines: [2],
        explanation: 'Empty array returns { min: null, max: null }.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let swaps = 0; // extreme record updates
  let arrayAccesses = 2;
  let stepId = 0;

  let min = nums[0]!;
  let max = nums[0]!;
  let minIdx = 0;
  let maxIdx = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: nums,
      auxiliaryValues: [min, max],
      auxiliaryLabel: `Watermarks · min = ${min} (idx 0) | max = ${max} (idx 0)`,
    },
    highlights: { 0: 'pivot' },
    pointers: [{ id: 'init', label: 'min=max', index: 0, tone: 'pivot' }],
    activeLines: [3, 4],
    explanation: `Initialize min = max = nums[0] = ${min}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const val = nums[i]!;
    arrayAccesses++;
    comparisons += 2;

    const updatedMin = val < min;
    const updatedMax = val > max;

    if (updatedMin) {
      min = val;
      minIdx = i;
      swaps++;
    }
    if (updatedMax) {
      max = val;
      maxIdx = i;
      swaps++;
    }

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) {
      highlights[k] = 'eliminated';
    }
    highlights[minIdx] = 'active';
    highlights[maxIdx] = 'found';
    if (!updatedMin && !updatedMax && i !== minIdx && i !== maxIdx) {
      highlights[i] = 'compare';
    }

    const pointers: PointerMarker[] = [
      { id: 'min', label: `min=${min}`, index: minIdx, tone: 'active' },
    ];
    if (maxIdx === minIdx) {
      pointers[0] = { id: 'minmax', label: `min=max=${min}`, index: minIdx, tone: 'pivot' };
    } else {
      pointers.push({ id: 'max', label: `max=${max}`, index: maxIdx, tone: 'found' });
    }
    if (i !== minIdx && i !== maxIdx) {
      pointers.push({ id: 'scan', label: `i=${i}`, index: i, tone: 'compare' });
    }

    const activeLines = [5];
    if (updatedMin) activeLines.push(6);
    if (updatedMax) activeLines.push(7);

    let msg = `Check i=${i} (${val}): stays between min=${min} and max=${max}.`;
    if (updatedMin && updatedMax) {
      msg = `Update both extremes at i=${i}: min = max = ${val}.`;
    } else if (updatedMin) {
      msg = `nums[${i}] = ${val} < previous min → new min = ${val}!`;
    } else if (updatedMax) {
      msg = `nums[${i}] = ${val} > previous max → new max = ${val}!`;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: nums,
        auxiliaryValues: [min, max],
        auxiliaryLabel: `Watermarks · min = ${min} (@${minIdx}) | max = ${max} (@${maxIdx})`,
      },
      highlights,
      pointers,
      activeLines,
      explanation: msg,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: updatedMin || updatedMax ? 'found' : 'compare',
        valueNorm: (i + 1) / Math.max(1, n),
      },
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) finalHighlights[k] = 'eliminated';
  finalHighlights[minIdx] = 'active';
  finalHighlights[maxIdx] = 'found';

  const finalPointers: PointerMarker[] =
    minIdx === maxIdx
      ? [{ id: 'min', label: `min=max=${min}`, index: minIdx, tone: 'found' }]
      : [
          { id: 'min', label: `min=${min}`, index: minIdx, tone: 'active' },
          { id: 'max', label: `max=${max}`, index: maxIdx, tone: 'found' },
        ];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: nums,
      auxiliaryValues: [min, max],
      auxiliaryLabel: `Result · min = ${min} (@${minIdx}) | max = ${max} (@${maxIdx})`,
    },
    highlights: finalHighlights,
    pointers: finalPointers,
    activeLines: [9],
    explanation: `Complete! Single pass found min = ${min} (index ${minIdx}) and max = ${max} (index ${maxIdx}).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const findMinAndMaxDefinition: AlgorithmDefinition<FindMinMaxInput, ArrayBarPayload> = {
  id: 'P29',
  slug: 'find-min-and-max',
  name: 'Find Min and Max in Array',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Comparison / Scan',
  source: 'repo',
  repoPath: 'Problems/Find-Min-and-Max-in-Array.js',
  stageType: 'array-bars',
  summary:
    'Tracks running minimum floor and maximum ceiling watermarks across a single linear scan.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(1)',
  },
  code: FIND_MIN_MAX_CODE,
  defaultInput: REPO_SAMPLE,
  presets: PRESETS,
  parseCustomInput: parseFindMinMaxInput,
  createRandomInput: createRandomFindMinMaxInput,
  generateSteps: generateFindMinMaxSteps,
};
