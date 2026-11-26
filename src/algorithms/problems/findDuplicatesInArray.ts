import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type DuplicatesArrayInput = readonly (string | number)[];

const FIND_DUPLICATES_CODE = [
  'const findDuplicates = (arr) => {',
  '  const counts = {};',
  '  const duplicates = [];',
  '  arr.forEach((el) => {',
  '    counts[el] = (counts[el] || 0) + 1;',
  '  });',
  '  for (const [key, value] of Object.entries(counts)) {',
  '    if (value > 1) {',
  '      duplicates.push({ element: key, count: value });',
  '    }',
  '  }',
  '  const uniqueArray = Object.keys(counts);',
  '  return { duplicates, uniqueArray };',
  '};',
].join('\n');

const REPO_NUMBER_ARRAY: DuplicatesArrayInput = [1, 2, 3, 2, 4, 5, 6, 3, 3, 7, 8, 8];
const REPO_STRING_ARRAY: DuplicatesArrayInput = [
  'apple',
  'banana',
  'apple',
  'orange',
  'banana',
  'grape',
  'apple',
];

const PRESETS: readonly InputPreset<DuplicatesArrayInput>[] = [
  {
    id: 'repo-numbers',
    label: 'Repo Sample (Numbers · 12 items)',
    description: 'Exact numberArray from Find-Duplicates-in-Array.js highlighting duplicates 2, 3, 8.',
    data: REPO_NUMBER_ARRAY,
  },
  {
    id: 'repo-strings',
    label: 'Repo Sample (Strings · 7 items)',
    description: 'Exact stringArray from Find-Duplicates-in-Array.js (apple×3, banana×2).',
    data: REPO_STRING_ARRAY,
  },
  {
    id: 'all-unique',
    label: 'All Distinct (No Duplicates)',
    description: 'Verifies unique-only arrays where every element count stays at 1.',
    data: [4, 9, 15, 22, 31, 40],
  },
];

export function parseFindDuplicatesInput(raw: string): DuplicatesArrayInput | null {
  const tokens = raw
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length < 2 || tokens.length > 16) {
    return null;
  }
  const numeric = tokens.map(Number);
  if (numeric.every((n) => Number.isFinite(n))) {
    return numeric;
  }
  return tokens;
}

export function createRandomDuplicatesInput(): DuplicatesArrayInput {
  return Array.from({ length: 10 }, () => Math.floor(Math.random() * 7) + 1);
}

export function generateFindDuplicatesSteps(
  input: DuplicatesArrayInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const arr = [...input];
  const n = arr.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  const counts = new Map<string, number>();

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const formatMapCells = (activeKey?: string): string[] =>
    Array.from(counts.entries()).map(([k, v]) =>
      k === activeKey ? `▶ ${k}: ${v}×` : `${k}: ${v}×`
    );

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: arr,
      secondaryCells: ['(empty map)'],
      secondaryLabel: 'Frequency Map counts{}',
      annotations: {
        Phase: 'Pass 1 · Count Frequencies',
        Unique: 0,
        Duplicates: 0,
      },
    },
    highlights: {},
    activeLines: [2, 3],
    explanation: `Initialize empty counts{} map and duplicates[] list for ${n} elements.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const val = arr[i]!;
    const key = String(val);
    arrayAccesses++;
    const prev = counts.get(key) ?? 0;
    const next = prev + 1;
    counts.set(key, next);
    comparisons++;

    const isRepeat = next > 1;
    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) {
      highlights[k] = String(arr[k]) === key ? 'compare' : 'sorted';
    }
    highlights[i] = isRepeat ? 'swap' : 'active';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: arr,
        secondaryCells: formatMapCells(key),
        secondaryLabel: 'Frequency Map counts{}',
        annotations: {
          Index: i,
          Element: key,
          Count: `${next}×`,
          DistinctKeys: counts.size,
        },
      },
      highlights,
      pointers: [{ id: 'i', label: `i=${i}`, index: i, tone: isRepeat ? 'swap' : 'active' }],
      activeLines: [4, 5],
      explanation: isRepeat
        ? `Scan i=${i} ("${key}"): repeat seen! Increment counts["${key}"] from ${prev} to ${next}.`
        : `Scan i=${i} ("${key}"): first occurrence → set counts["${key}"] = 1.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: isRepeat ? 'swap' : 'compare', valueNorm: (i + 1) / Math.max(1, n) },
    });
  }

  const duplicates: { key: string; count: number }[] = [];
  for (const [key, value] of counts.entries()) {
    comparisons++;
    const isDup = value > 1;
    if (isDup) {
      duplicates.push({ key, count: value });
    }

    const highlights: Record<number, SemanticVizState> = {};
    for (let idx = 0; idx < n; idx++) {
      if (String(arr[idx]) === key) {
        highlights[idx] = isDup ? 'found' : 'eliminated';
      } else {
        highlights[idx] = 'default';
      }
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: arr,
        secondaryCells:
          duplicates.length > 0
            ? duplicates.map((d) => `${d.key} (${d.count}×)`)
            : ['(none yet)'],
        secondaryLabel: 'Detected Duplicates (count > 1)',
        annotations: {
          Phase: 'Pass 2 · Inspect counts',
          Key: `${key} (${value}×)`,
          DuplicatesFound: duplicates.length,
        },
      },
      highlights,
      activeLines: isDup ? [7, 8, 9] : [7, 8],
      explanation: isDup
        ? `Inspect counts["${key}"] = ${value} > 1 → push { element: "${key}", count: ${value} } to duplicates[].`
        : `Inspect counts["${key}"] = 1 → unique entry, skip duplicates[].`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: isDup ? 'found' : 'compare', valueNorm: 0.7 },
    });
  }

  const dupSet = new Set(duplicates.map((d) => d.key));
  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < n; idx++) {
    finalHighlights[idx] = dupSet.has(String(arr[idx])) ? 'found' : 'sorted';
  }

  const uniqueArray = Array.from(counts.keys());

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: arr,
      secondaryCells: uniqueArray,
      secondaryLabel: `Unique Keys (${uniqueArray.length}) · Duplicates: [${
        duplicates.length > 0 ? duplicates.map((d) => `${d.key}×${d.count}`).join(', ') : 'none'
      }]`,
      annotations: {
        Status: 'Complete',
        Duplicates: duplicates.length,
        UniqueCount: uniqueArray.length,
      },
    },
    highlights: finalHighlights,
    activeLines: [12, 13],
    explanation:
      duplicates.length > 0
        ? `Complete! Found ${duplicates.length} duplicated value(s): ${duplicates.map((d) => `"${d.key}" (${d.count}×)`).join(', ')}. Unique keys (${uniqueArray.length}): [${uniqueArray.join(', ')}].`
        : `Complete! No duplicates detected — all ${uniqueArray.length} elements are distinct.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const findDuplicatesInArrayDefinition: AlgorithmDefinition<
  DuplicatesArrayInput,
  MemoryCellPayload
> = {
  id: 'P26',
  slug: 'find-duplicates-in-array',
  name: 'Find Duplicates in Array',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Hashing & Sets',
  source: 'repo',
  repoPath: 'Problems/Find-Duplicates-in-Array.js',
  stageType: 'memory-cells',
  summary:
    'Builds a frequency map over array elements to extract repeated items and unique keys.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: FIND_DUPLICATES_CODE,
  defaultInput: REPO_NUMBER_ARRAY,
  presets: PRESETS,
  parseCustomInput: parseFindDuplicatesInput,
  createRandomInput: createRandomDuplicatesInput,
  generateSteps: generateFindDuplicatesSteps,
};
