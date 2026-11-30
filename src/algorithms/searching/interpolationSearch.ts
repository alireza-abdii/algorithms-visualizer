import { createMetricSnapshot } from '@/algorithms/registry';
import { parseSortedArraySearchInput } from '@/algorithms/searching/binarySearch';
import type { ArraySearchInput } from '@/algorithms/searching/linearSearch';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const INTERPOLATION_SEARCH_CODE = [
  'const interpolationSearch = (arr, target) => {',
  '  let low = 0;',
  '  let high = arr.length - 1;',
  '',
  '  while (low <= high && target >= arr[low] && target <= arr[high]) {',
  '    const pos = low === high || arr[high] === arr[low]',
  '      ? low',
  '      : low + Math.floor(((target - arr[low]) * (high - low)) / (arr[high] - arr[low]));',
  '',
  '    if (arr[pos] === target) return pos;',
  '    if (arr[pos] < target) {',
  '      low = pos + 1;',
  '    } else {',
  '      high = pos - 1;',
  '    }',
  '  }',
  '',
  '  return -1;',
  '};',
].join('\n');

const DEFAULT_INPUT: ArraySearchInput = {
  values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  target: 70,
};

function buildRangeHighlights(
  length: number,
  low: number,
  high: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    if (idx < low || idx > high) {
      highlights[idx] = 'eliminated';
    }
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

function buildProbePointers(
  low: number,
  high: number,
  pos?: { index: number; tone: SemanticVizState }
): PointerMarker[] {
  const pointers: PointerMarker[] = [{ id: 'low', label: 'low', index: low, tone: 'active' }];
  if (pos !== undefined) {
    pointers.push({ id: 'pos', label: 'pos', index: pos.index, tone: pos.tone });
  }
  pointers.push({ id: 'high', label: 'high', index: high, tone: 'active' });
  return pointers;
}

export function generateInterpolationSearchSteps(
  input: ArraySearchInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const wasSorted = input.values.every(
    (val, idx, arr) => idx === 0 || (arr[idx - 1] ?? val) <= val
  );
  const values = wasSorted ? [...input.values] : [...input.values].sort((a, b) => a - b);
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
        activeLines: [18],
        explanation: `Array is empty; target ${target} cannot be found (return -1).`,
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let low = 0;
  let high = n - 1;
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;
  const probeTrail: string[] = [];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      windowRange: [low, high],
      annotations: { low, high, status: 'init' },
    },
    highlights: buildRangeHighlights(n, low, high),
    pointers: buildProbePointers(low, high),
    activeLines: [1, 2, 3],
    explanation: wasSorted
      ? `Initialize Interpolation Search bounds low = 0, high = ${high} for target = ${target}.`
      : `Sorted input ascending first, then set low = 0, high = ${high} for target = ${target}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (low <= high) {
    const lowVal = values[low];
    const highVal = values[high];
    if (lowVal === undefined || highVal === undefined) {
      break;
    }

    comparisons += 2;
    arrayAccesses += 2;
    const inValueBounds = target >= lowVal && target <= highVal;

    if (!inValueBounds) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [low, high],
          ...(probeTrail.length > 0
            ? { secondaryCells: [...probeTrail], secondaryLabel: 'Estimated Probe Trail' }
            : {}),
          annotations: {
            low,
            high,
            range: `${lowVal}..${highVal}`,
            status: 'out-of-bounds',
          },
        },
        highlights: buildRangeHighlights(n, n, -1),
        pointers: buildProbePointers(low, high),
        activeLines: [5, 18],
        explanation: `Target ${target} falls outside endpoint values [${lowVal}..${highVal}] — terminate early and return -1.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 0.2 },
      });
      return steps;
    }

    const pos =
      low === high || highVal === lowVal
        ? low
        : low + Math.floor(((target - lowVal) * (high - low)) / (highVal - lowVal));
    const posVal = values[pos];
    if (posVal === undefined) {
      break;
    }

    const fraction =
      highVal === lowVal ? 0 : Number(((target - lowVal) / (highVal - lowVal)).toFixed(2));
    probeTrail.push(`pos=${pos}(${posVal})`);

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [low, high],
        secondaryCells: [...probeTrail],
        secondaryLabel: 'Estimated Probe Trail',
        annotations: {
          low,
          high,
          slopeRatio: fraction,
          pos,
        },
      },
      highlights: buildRangeHighlights(n, low, high, { [pos]: 'pivot' }),
      pointers: buildProbePointers(low, high, { index: pos, tone: 'pivot' }),
      activeLines: [5, 6, 7, 8],
      explanation:
        low === high || highVal === lowVal
          ? `Endpoints share value ${lowVal}; probe pos = ${pos}.`
          : `Linear slope estimate (${fraction * 100}% across [${lowVal}..${highVal}]): pos = ${low} + floor(((${target} - ${lowVal}) × (${high} - ${low})) / (${highVal} - ${lowVal})) = ${pos}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    });

    comparisons++;
    arrayAccesses++;
    const norm = n > 1 ? pos / (n - 1) : 0.5;

    if (posVal === target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [low, high],
          secondaryCells: [...probeTrail],
          secondaryLabel: 'Estimated Probe Trail',
          annotations: { low, pos, high, status: 'match' },
        },
        highlights: buildRangeHighlights(n, low, high, { [pos]: 'found' }),
        pointers: buildProbePointers(low, high, { index: pos, tone: 'found' }),
        activeLines: [10],
        explanation: `Compare arr[${pos}] (${posVal}) === target (${target}): hit!`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: norm },
      });

      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [pos, pos],
          secondaryCells: [...probeTrail],
          secondaryLabel: 'Estimated Probe Trail',
          annotations: { foundAt: pos, probes: probeTrail.length },
        },
        highlights: buildRangeHighlights(n, pos, pos, { [pos]: 'found' }),
        pointers: [{ id: 'found', label: 'found', index: pos, tone: 'found' }],
        activeLines: [10],
        explanation: `Return index ${pos} in ${probeTrail.length} interpolation probe${probeTrail.length === 1 ? '' : 's'}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return steps;
    }

    const goRight = posVal < target;
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...values],
        target,
        windowRange: [low, high],
        secondaryCells: [...probeTrail],
        secondaryLabel: 'Estimated Probe Trail',
        annotations: {
          low,
          pos,
          high,
          status: goRight ? 'too-low' : 'too-high',
        },
      },
      highlights: buildRangeHighlights(n, low, high, { [pos]: 'compare' }),
      pointers: buildProbePointers(low, high, { index: pos, tone: 'compare' }),
      activeLines: goRight ? [11, 12] : [13, 14],
      explanation: goRight
        ? `arr[${pos}] (${posVal}) < target (${target}) — set low = pos + 1 = ${pos + 1}.`
        : `arr[${pos}] (${posVal}) > target (${target}) — set high = pos - 1 = ${pos - 1}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: norm },
    });

    if (goRight) {
      low = pos + 1;
    } else {
      high = pos - 1;
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      ...(probeTrail.length > 0
        ? { secondaryCells: [...probeTrail], secondaryLabel: 'Estimated Probe Trail' }
        : {}),
      annotations: { low, high, result: -1 },
    },
    highlights: buildRangeHighlights(n, n, -1),
    activeLines: [18],
    explanation: `Bounds crossed (low = ${low} > high = ${high}); target ${target} not found (return -1).`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 0.2 },
  });

  return steps;
}

export const interpolationSearchDefinition: AlgorithmDefinition<
  ArraySearchInput,
  MemoryCellPayload
> = {
  id: 'A04',
  slug: 'interpolation-search',
  name: 'Interpolation Search',
  category: 'searching',
  subcategory: '1D Array Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Interpolation-Search.js',
  stageType: 'memory-cells',
  summary:
    'Estimates the target probe position geometrically along the value slope between low and high.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(log log n)',
    timeWorst: 'O(n)',
    space: 'O(1)',
  },
  code: INTERPOLATION_SEARCH_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Uniform Grid Hit (Target 70)',
      description: 'Repo sample from Search-Algorithms/Interpolation-Search.js hits in 1 probe.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'non-uniform',
      label: 'Non-Uniform Curve (Target 45)',
      description: 'Demonstrates iterative slope refinement on an accelerating sequence.',
      data: { values: [2, 5, 8, 12, 19, 27, 45, 72, 110, 160], target: 45 },
    },
    {
      id: 'skewed-outlier',
      label: 'Extreme Outlier (O(n) Skew)',
      description: 'Large tail outlier compresses early estimates toward low indices.',
      data: { values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 250], target: 8 },
    },
    {
      id: 'missing-target',
      label: 'Missing Target (-1)',
      description: 'Probes near value ratio 0.5 and exits once target exits [arr[low], arr[high]].',
      data: { values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], target: 55 },
    },
  ],
  parseCustomInput: parseSortedArraySearchInput,
  createRandomInput: (): ArraySearchInput => {
    const step = Math.floor(Math.random() * 8) + 5;
    const raw = Array.from(
      { length: 10 },
      (_, idx) => (idx + 1) * step + Math.floor(Math.random() * 4)
    );
    const pickExisting = Math.random() < 0.78;
    const target = pickExisting
      ? (raw[Math.floor(Math.random() * raw.length)] ?? 0)
      : (raw[4] ?? 20) + 1;
    return { values: raw, target };
  },
  generateSteps: generateInterpolationSearchSteps,
};
