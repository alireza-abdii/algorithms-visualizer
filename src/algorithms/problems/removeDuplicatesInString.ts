import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const REMOVE_DUPLICATES_CODE = [
  'const removeDuplicates = (str) => {',
  '  const seen = new Set();',
  '  let result = "";',
  '  for (const char of str) {',
  '    if (!seen.has(char)) {',
  '      seen.add(char);',
  '      result += char;',
  '    }',
  '  }',
  '  return result;',
  '};',
].join('\n');

const REPO_STRING = 'abacbdceffg';

const PRESETS: readonly InputPreset<string>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample ("abacbdceffg")',
    description: 'Exact string from Find-Duplicates-in-String.js reducing to "abcdefg".',
    data: REPO_STRING,
  },
  {
    id: 'programming',
    label: 'Word Filter ("programming")',
    description: 'Strips repeated r, g, m characters → "progamin".',
    data: 'programming',
  },
  {
    id: 'mississippi',
    label: 'High Collision ("mississippi")',
    description: '7 duplicate characters eliminated down to 4 unique characters ("misp").',
    data: 'mississippi',
  },
];

export function parseRemoveDuplicatesStringInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 2 || trimmed.length > 24) {
    return null;
  }
  return trimmed;
}

export function createRandomStringInput(): string {
  const alphabet = 'abcdefg';
  return Array.from(
    { length: 11 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)]!
  ).join('');
}

export function generateRemoveDuplicatesStringSteps(
  input: string
): readonly VisualizationStep<MemoryCellPayload>[] {
  const chars = input.split('');
  const n = chars.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  const seen = new Set<string>();
  const keptIndices = new Set<number>();
  const rejectedIndices = new Set<number>();
  const resultChars: string[] = [];

  let comparisons = 0;
  let arrayAccesses = 0;
  let swaps = 0; // characters appended
  let stepId = 0;

  const displayChar = (ch: string) => (ch === ' ' ? '␣' : ch);
  const formattedCells = chars.map(displayChar);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: formattedCells,
      secondaryCells: ['(empty)'],
      secondaryLabel: 'Deduped Output String (result)',
      annotations: {
        SeenSet: '{}',
        Kept: 0,
        Skipped: 0,
      },
    },
    highlights: {},
    activeLines: [1, 2, 3],
    explanation: `Initialize empty Set seen{} and empty output string for "${input}" (${n} characters).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const ch = chars[i]!;
    const label = displayChar(ch);
    arrayAccesses++;
    comparisons++;
    const isFresh = !seen.has(ch);

    if (isFresh) {
      seen.add(ch);
      keptIndices.add(i);
      resultChars.push(label);
      swaps++;
    } else {
      rejectedIndices.add(i);
    }

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) {
      highlights[k] = keptIndices.has(k) ? 'sorted' : 'eliminated';
    }
    highlights[i] = isFresh ? 'found' : 'compare';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: formattedCells,
        secondaryCells: resultChars.length > 0 ? [...resultChars] : ['(empty)'],
        secondaryLabel: `Deduped Output String: "${resultChars.join('')}"`,
        annotations: {
          Index: i,
          Char: label,
          SeenSet: `{${Array.from(seen).map(displayChar).join(', ')}}`,
          Skipped: rejectedIndices.size,
        },
      },
      highlights,
      pointers: [
        {
          id: 'char',
          label: isFresh ? 'keep' : 'dup',
          index: i,
          tone: isFresh ? 'found' : 'compare',
        },
      ],
      activeLines: isFresh ? [4, 5, 6, 7] : [4, 5],
      explanation: isFresh
        ? `char '${label}' at [${i}] is not in seen → add to seen{} and append to result ("${resultChars.join('')}").`
        : `char '${label}' at [${i}] is already in seen → skip duplicate!`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: isFresh ? 'found' : 'compare', valueNorm: (i + 1) / Math.max(1, n) },
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) {
    finalHighlights[k] = keptIndices.has(k) ? 'found' : 'eliminated';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: formattedCells,
      secondaryCells: [...resultChars],
      secondaryLabel: `Final Output String: "${resultChars.join('')}"`,
      annotations: {
        Status: 'Complete',
        OriginalLen: n,
        DedupedLen: resultChars.length,
        Removed: rejectedIndices.size,
      },
    },
    highlights: finalHighlights,
    activeLines: [10],
    explanation: `Complete! Reduced "${input}" (${n} chars) to "${resultChars.join('')}" (${resultChars.length} unique characters).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const removeDuplicatesInStringDefinition: AlgorithmDefinition<string, MemoryCellPayload> = {
  id: 'P27',
  slug: 'remove-duplicates-in-string',
  name: 'Remove Duplicates in String',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Hashing & Sets',
  source: 'repo',
  repoPath: 'Problems/Find-Duplicates-in-String.js',
  stageType: 'memory-cells',
  summary:
    'Streams characters through a Set filter, appending only unseen characters to the output.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(k)',
  },
  code: REMOVE_DUPLICATES_CODE,
  defaultInput: REPO_STRING,
  presets: PRESETS,
  parseCustomInput: parseRemoveDuplicatesStringInput,
  createRandomInput: createRandomStringInput,
  generateSteps: generateRemoveDuplicatesStringSteps,
};
