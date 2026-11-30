import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  InputPreset,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type ContainerHeightsInput = readonly number[];

const CONTAINER_WATER_CODE = [
  'const maxArea = (heights) => {',
  '  let left = 0, right = heights.length - 1;',
  '  let bestArea = 0, bestPair = [0, 0];',
  '  while (left < right) {',
  '    const width = right - left;',
  '    const h = Math.min(heights[left], heights[right]);',
  '    const area = width * h;',
  '    if (area > bestArea) { bestArea = area; bestPair = [left, right]; }',
  '    if (heights[left] < heights[right]) left++;',
  '    else right--;',
  '  }',
  '  return { bestArea, bestPair };',
  '};',
].join('\n');

const DEFAULT_HEIGHTS: ContainerHeightsInput = [1, 8, 6, 2, 5, 4, 8, 3, 7];

const PRESETS: readonly InputPreset<ContainerHeightsInput>[] = [
  {
    id: 'classic-49',
    label: 'Classic Heights ([1,8,6,2,5,4,8,3,7] → 49)',
    description: 'Maximum trapped area 49 = min(8, 7) × (8 - 1) between indices 1 and 8.',
    data: DEFAULT_HEIGHTS,
  },
  {
    id: 'outer-walls',
    label: 'Strong Outer Walls ([6, 2, 5, 4, 6] → 24)',
    description: 'Initial full-span container [0, 4] already achieves global optimum 24.',
    data: [6, 2, 5, 4, 6],
  },
  {
    id: 'symmetrical-peak',
    label: 'Twin Center Peaks ([2, 5, 9, 9, 5, 2] → 15)',
    description: 'Shows intermediate height [1..4] outperforming narrow tall center [2..3].',
    data: [2, 5, 9, 9, 5, 2],
  },
];

export function parseContainerHeightsInput(raw: string): ContainerHeightsInput | null {
  const nums = raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (nums.length < 2 || nums.length > 16 || nums.some((v) => !Number.isFinite(v) || v < 0)) {
    return null;
  }
  return nums;
}

export function createRandomContainerHeightsInput(): ContainerHeightsInput {
  return Array.from({ length: 9 }, () => Math.floor(Math.random() * 10) + 1);
}

export function generateContainerWaterSteps(
  input: ContainerHeightsInput
): readonly VisualizationStep<ArrayBarPayload>[] {
  const heights = [...input];
  const n = heights.length;
  const steps: VisualizationStep<ArrayBarPayload>[] = [];

  if (n < 2) {
    return [
      {
        id: 0,
        payload: { kind: 'array-bars', values: heights },
        highlights: {},
        activeLines: [1],
        explanation: 'At least 2 walls are required to hold water.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let left = 0;
  let right = n - 1;
  let bestArea = -1;
  let bestL = 0;
  let bestR = n - 1;

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: heights,
      auxiliaryLabel: 'Place converging pointers left = 0 and right = n - 1 at widest span',
    },
    highlights: {
      [left]: 'active',
      [right]: 'active',
    },
    pointers: [
      { id: 'L', label: 'L=0', index: left, tone: 'active' },
      { id: 'R', label: `R=${right}`, index: right, tone: 'active' },
    ],
    activeLines: [2, 3],
    explanation: `Start Two-Pointer scan at widest span: left = 0 (h=${heights[0]}), right = ${right} (h=${heights[right]}).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (left < right) {
    const hL = heights[left]!;
    const hR = heights[right]!;
    const width = right - left;
    const waterLevel = Math.min(hL, hR);
    const area = width * waterLevel;
    arrayAccesses += 2;
    comparisons++;

    const improved = area > bestArea;
    if (improved) {
      bestArea = area;
      bestL = left;
      bestR = right;
    }

    const leftShorter = hL < hR;
    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) {
      if (k === left || k === right) {
        highlights[k] = improved ? 'found' : 'compare';
      } else if (k > left && k < right) {
        highlights[k] = 'sorted';
      } else {
        highlights[k] = 'eliminated';
      }
    }

    const pointers: PointerMarker[] = [
      {
        id: 'L',
        label: `L=${left} (h=${hL})${leftShorter ? ' ↓' : ''}`,
        index: left,
        tone: improved ? 'found' : leftShorter ? 'swap' : 'active',
      },
      {
        id: 'R',
        label: `R=${right} (h=${hR})${!leftShorter ? ' ↓' : ''}`,
        index: right,
        tone: improved ? 'found' : !leftShorter ? 'swap' : 'active',
      },
    ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: heights,
        pivotValue: waterLevel,
        auxiliaryValues: [width, waterLevel, area, bestArea],
        auxiliaryLabel: `Span [${left}..${right}]: width=${width} × level=${waterLevel} = area ${area} · Best=${bestArea} @[${bestL},${bestR}]`,
      },
      highlights,
      pointers,
      activeLines: improved ? [5, 6, 7, 8, leftShorter ? 9 : 10] : [5, 6, 7, leftShorter ? 9 : 10],
      explanation:
        `[${left}, ${right}] holds area ${width} × min(${hL}, ${hR}) = ${area}` +
        (improved ? ` → NEW BEST (${bestArea})! ` : ` (≤ best ${bestArea}). `) +
        `Advance shorter wall: ${leftShorter ? `left ${left} → ${left + 1}` : `right ${right} → ${right - 1}`}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: improved ? 'found' : 'compare',
        valueNorm: Math.min(1, area / Math.max(1, bestArea)),
      },
    });

    if (leftShorter) {
      left++;
    } else {
      right--;
    }
  }

  const finalWater = Math.min(heights[bestL]!, heights[bestR]!);
  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) {
    if (k === bestL || k === bestR) {
      finalHighlights[k] = 'found';
    } else if (k > bestL && k < bestR) {
      finalHighlights[k] = 'active';
    } else {
      finalHighlights[k] = 'eliminated';
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: heights,
      pivotValue: finalWater,
      auxiliaryValues: [bestR - bestL, finalWater, bestArea],
      auxiliaryLabel: `Maximum Container [${bestL}..${bestR}]: width=${bestR - bestL} × level=${finalWater} = ${bestArea}`,
    },
    highlights: finalHighlights,
    pointers: [
      { id: 'bestL', label: `L*=${bestL}`, index: bestL, tone: 'found' },
      { id: 'bestR', label: `R*=${bestR}`, index: bestR, tone: 'found' },
    ],
    activeLines: [12],
    explanation: `Complete! Maximum container between walls ${bestL} (h=${heights[bestL]}) and ${bestR} (h=${heights[bestR]}) holds area = ${bestArea}.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const containerWithMostWaterDefinition: AlgorithmDefinition<
  ContainerHeightsInput,
  ArrayBarPayload
> = {
  id: 'P35',
  slug: 'container-with-most-water',
  name: 'Container With Most Water (Two-Pointer)',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Two-Pointers',
  source: 'added',
  stageType: 'array-bars',
  summary:
    'Converges left and right wall pointers inward from the shorter height to maximize trapped area.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(1)',
  },
  code: CONTAINER_WATER_CODE,
  defaultInput: DEFAULT_HEIGHTS,
  presets: PRESETS,
  parseCustomInput: parseContainerHeightsInput,
  createRandomInput: createRandomContainerHeightsInput,
  generateSteps: generateContainerWaterSteps,
};
