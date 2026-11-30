import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface FindPairsInput {
  values: readonly number[];
  target: number;
}

const FIND_PAIRS_CODE = [
  'const findPairs = (arr, target) => {',
  '  const seen = new Set();',
  '  const pairs = [];',
  '  for (const num of arr) {',
  '    const complement = target - num;',
  '    if (seen.has(complement)) {',
  '      pairs.push([complement, num]);',
  '    }',
  '    seen.add(num);',
  '  }',
  '  return pairs;',
  '};',
].join('\n');

const REPO_SAMPLE: FindPairsInput = {
  values: [2, 7, 11, 15, -2, 3, 6, 4],
  target: 9,
};

const PRESETS: readonly InputPreset<FindPairsInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (target = 9 → 3 pairs)',
    description:
      'Exact array [2, 7, 11, 15, -2, 3, 6, 4] from Find-Pairs.js matching 2+7, 11+-2, 3+6.',
    data: REPO_SAMPLE,
  },
  {
    id: 'mixed-negatives',
    label: 'Signed Complements (target = 6)',
    description: 'Discovers (-1,7), (3,3→skipped until seen), (-4,10), (2,4) in O(n).',
    data: { values: [-1, 7, 4, 2, 10, -4, 3, 3], target: 6 },
  },
  {
    id: 'no-pair',
    label: 'No Complement Hit (target = 10)',
    description: 'Demonstrates full O(n) single pass returning empty pairs[] cleanly.',
    data: { values: [1, 4, 8, 12, 17], target: 10 },
  },
];

export function parseFindPairsInput(raw: string): FindPairsInput | null {
  const [arrPart, targetPart] = raw.split('|').map((s) => s.trim());
  const values = (arrPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (values.length < 2 || values.length > 16 || values.some((v) => !Number.isFinite(v))) {
    return null;
  }

  let target = 9;
  if (targetPart !== undefined && targetPart.length > 0) {
    const parsedTarget = Number(targetPart);
    if (!Number.isFinite(parsedTarget)) {
      return null;
    }
    target = parsedTarget;
  }

  return { values, target };
}

export function createRandomFindPairsInput(): FindPairsInput {
  const values = Array.from({ length: 8 }, () => Math.floor(Math.random() * 15) - 2);
  const i = 0;
  const j = Math.floor(Math.random() * (values.length - 1)) + 1;
  return {
    values,
    target: (values[i] ?? 2) + (values[j] ?? 7),
  };
}

export function generateFindPairsSteps(
  input: FindPairsInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const arr = [...input.values];
  const { target } = input;
  const n = arr.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  const seenIndex = new Map<number, number>();
  const pairs: [number, number][] = [];
  const matchedIndices = new Set<number>();

  let comparisons = 0;
  let arrayAccesses = 0;
  let swaps = 0; // pairs found
  let stepId = 0;

  const formatPairs = (): string[] =>
    pairs.length > 0 ? pairs.map(([a, b]) => `[${a}, ${b}]`) : ['(none yet)'];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: arr,
      target,
      secondaryCells: ['(empty)'],
      secondaryLabel: 'Discovered Target-Sum Pairs',
      annotations: {
        SeenSet: '{}',
        PairsFound: 0,
      },
    },
    highlights: {},
    activeLines: [2, 3],
    explanation: `Initialize empty seen Set and pairs[] list to find pairs summing to target = ${target}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const num = arr[i]!;
    const complement = target - num;
    arrayAccesses++;
    comparisons++;

    const matchIdx = seenIndex.get(complement);
    const hit = matchIdx !== undefined;

    if (hit) {
      pairs.push([complement, num]);
      matchedIndices.add(matchIdx);
      matchedIndices.add(i);
      swaps++;
    }

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) {
      if (hit && k === matchIdx) {
        highlights[k] = 'found';
      } else if (matchedIndices.has(k)) {
        highlights[k] = 'sorted';
      } else {
        highlights[k] = 'default';
      }
    }
    highlights[i] = hit ? 'found' : 'active';

    const pointers: PointerMarker[] = [
      { id: 'num', label: `num=${num}`, index: i, tone: hit ? 'found' : 'active' },
    ];
    if (hit && matchIdx !== undefined) {
      pointers.push({ id: 'comp', label: `comp=${complement}`, index: matchIdx, tone: 'found' });
    }

    const seenDisplayBefore = Array.from(seenIndex.keys()).join(', ');

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: arr,
        target,
        secondaryCells: formatPairs(),
        secondaryLabel: 'Discovered Target-Sum Pairs',
        annotations: {
          Index: i,
          Need: `${target} - (${num}) = ${complement}`,
          SeenSet: `{${seenDisplayBefore}}`,
          PairsFound: pairs.length,
        },
      },
      highlights,
      pointers,
      activeLines: hit ? [4, 5, 6, 7] : [4, 5, 6],
      explanation: hit
        ? `num = ${num} → complement = ${target} - (${num}) = ${complement} IS in seen (idx ${matchIdx})! Record pair [${complement}, ${num}].`
        : `num = ${num} → complement = ${complement} is NOT in seen{${seenDisplayBefore}}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: hit ? 'found' : 'compare', valueNorm: (i + 1) / Math.max(1, n) },
    });

    if (!seenIndex.has(num)) {
      seenIndex.set(num, i);
    }

    const afterHighlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k <= i; k++) {
      afterHighlights[k] = matchedIndices.has(k) ? 'found' : 'sorted';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: arr,
        target,
        secondaryCells: formatPairs(),
        secondaryLabel: 'Discovered Target-Sum Pairs',
        annotations: {
          AddedToSeen: num,
          SeenSet: `{${Array.from(seenIndex.keys()).join(', ')}}`,
          PairsFound: pairs.length,
        },
      },
      highlights: afterHighlights,
      pointers: [{ id: 'num', label: `seen+${num}`, index: i, tone: 'pivot' }],
      activeLines: [9],
      explanation: `Insert ${num} into seen Set → seen = {${Array.from(seenIndex.keys()).join(', ')}}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) {
    finalHighlights[k] = matchedIndices.has(k) ? 'found' : 'eliminated';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: arr,
      target,
      secondaryCells: formatPairs(),
      secondaryLabel: `Final Result · ${pairs.length} Pair(s) Summing to ${target}`,
      annotations: {
        Status: 'Complete',
        TotalPairs: pairs.length,
      },
    },
    highlights: finalHighlights,
    activeLines: [11],
    explanation:
      pairs.length > 0
        ? `Complete! Found ${pairs.length} pair(s) summing to ${target}: ${pairs.map((p) => `[${p[0]}, ${p[1]}]`).join(', ')}.`
        : `Complete! No pair in [${arr.join(', ')}] sums to ${target}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const findPairsDefinition: AlgorithmDefinition<FindPairsInput, MemoryCellPayload> = {
  id: 'P32',
  slug: 'find-pairs',
  name: 'Find Target-Sum Pairs (Two-Sum)',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Hashing & Sets',
  source: 'repo',
  repoPath: 'Problems/Find-Pairs.js',
  stageType: 'memory-cells',
  summary:
    'Probes a seen Set for target - num complements in a single O(n) pass to collect matching pairs.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: FIND_PAIRS_CODE,
  defaultInput: REPO_SAMPLE,
  presets: PRESETS,
  parseCustomInput: parseFindPairsInput,
  createRandomInput: createRandomFindPairsInput,
  generateSteps: generateFindPairsSteps,
};
