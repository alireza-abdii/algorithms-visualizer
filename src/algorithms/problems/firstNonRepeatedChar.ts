import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const FIRST_NON_REPEATED_CODE = [
  'const firstNonRepeatedChar = (str) => {',
  '  const count = {};',
  '  for (let i = 0; i < str.length; i++) {',
  '    const char = str[i];',
  '    count[char] = (count[char] || 0) + 1;',
  '  }',
  '  for (const key in count) {',
  '    if (count[key] === 1) return key;',
  '  }',
  '  return null;',
  '};',
].join('\n');

const COMPACT_DEFAULT = 'swiss';
const REPO_SENTENCE = 'the quick brown fox jumps then quickly blow air';

const PRESETS: readonly InputPreset<string>[] = [
  {
    id: 'swiss',
    label: 'Classic Concise ("swiss" → w)',
    description: 'Clean 5-character example clearly highlighting Pass 1 tally and Pass 2 return.',
    data: COMPACT_DEFAULT,
  },
  {
    id: 'repo-pangram',
    label: 'Repo Sample (47-char sentence → f)',
    description:
      'Exact test string from Find-First-Non-Repeated-Char.js where "f" is the first count-1 char.',
    data: REPO_SENTENCE,
  },
  {
    id: 'middle-unique',
    label: 'Middle Unique ("abacabadab" → c)',
    description: 'a, b repeat heavily before hitting single-occurrence "c".',
    data: 'abacabadab',
  },
  {
    id: 'all-repeated',
    label: 'No Unique Char ("aabbcc" → null)',
    description: 'Every character count exceeds 1, returning null after Pass 2.',
    data: 'aabbcc',
  },
];

export function parseFirstNonRepeatedInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 1 || trimmed.length > 52) {
    return null;
  }
  return trimmed;
}

export function createRandomFirstNonRepeatedInput(): string {
  const pool = 'abcde';
  return Array.from({ length: 9 }, () => pool[Math.floor(Math.random() * pool.length)]!).join('');
}

export function generateFirstNonRepeatedSteps(
  input: string
): readonly VisualizationStep<MemoryCellPayload>[] {
  const chars = input.split('');
  const n = chars.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  const counts = new Map<string, number>();

  const displayChar = (ch: string) => (ch === ' ' ? '␣' : ch);
  const formattedCells = chars.map(displayChar);

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const formatHistogram = (focusKey?: string): string[] =>
    Array.from(counts.entries()).map(([k, v]) => {
      const label = displayChar(k);
      return k === focusKey ? `▶ ${label}:${v}` : `${label}:${v}`;
    });

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: formattedCells,
      secondaryCells: ['(empty count{})'],
      secondaryLabel: 'Pass 1 · Character Frequency Table count{}',
      annotations: {
        Phase: 'Init',
        Length: n,
      },
    },
    highlights: {},
    activeLines: [1, 2],
    explanation: `Initialize frequency table count{} for "${input}" (${n} characters).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  // Note: When sentence is long (e.g. 47 chars), step Pass 1 character-by-character faithfully
  // because 47 + ~15 = ~62 frames, well within comfortable interactive scrubber length!
  for (let i = 0; i < n; i++) {
    const ch = chars[i]!;
    arrayAccesses++;
    comparisons++;
    const nextCount = (counts.get(ch) ?? 0) + 1;
    counts.set(ch, nextCount);

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) {
      highlights[k] = chars[k] === ch ? 'compare' : 'sorted';
    }
    highlights[i] = nextCount > 1 ? 'compare' : 'active';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: formattedCells,
        secondaryCells: formatHistogram(ch),
        secondaryLabel: 'Pass 1 · Character Frequency Table count{}',
        annotations: {
          Pass: '1/2 (Count)',
          Index: i,
          Char: displayChar(ch),
          Count: nextCount,
        },
      },
      highlights,
      pointers: [
        { id: 'i', label: `i=${i}`, index: i, tone: nextCount > 1 ? 'compare' : 'active' },
      ],
      activeLines: [3, 4, 5],
      explanation: `Pass 1 [i=${i}]: count['${displayChar(ch)}'] = ${nextCount}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: (i + 1) / Math.max(1, n) },
    });
  }

  let winner: string | null = null;
  for (const [key, val] of counts.entries()) {
    comparisons++;
    const isUnique = val === 1;
    const highlights: Record<number, SemanticVizState> = {};
    let firstIdx = -1;
    for (let idx = 0; idx < n; idx++) {
      if (chars[idx] === key) {
        if (firstIdx === -1) firstIdx = idx;
        highlights[idx] = isUnique ? 'found' : 'eliminated';
      } else {
        highlights[idx] = 'default';
      }
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: formattedCells,
        ...(isUnique ? { target: displayChar(key) } : {}),
        secondaryCells: formatHistogram(key),
        secondaryLabel: 'Pass 2 · Scanning First Key with count === 1',
        annotations: {
          Pass: '2/2 (Lookup)',
          CheckKey: `'${displayChar(key)}'`,
          Count: val,
        },
      },
      highlights,
      pointers:
        firstIdx >= 0
          ? [
              {
                id: 'key',
                label: `${displayChar(key)}:${val}`,
                index: firstIdx,
                tone: isUnique ? 'found' : 'eliminated',
              },
            ]
          : undefined,
      activeLines: isUnique ? [7, 8] : [7],
      explanation: isUnique
        ? `Pass 2: count['${displayChar(key)}'] === 1! Found first non-repeated character '${displayChar(key)}'.`
        : `Pass 2: count['${displayChar(key)}'] = ${val} ≠ 1 → continue scanning.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: isUnique
        ? { type: 'complete', valueNorm: 1 }
        : { type: 'compare', valueNorm: 0.5 },
    });

    if (isUnique) {
      winner = key;
      break;
    }
  }

  if (winner === null) {
    const allElim: Record<number, SemanticVizState> = {};
    for (let idx = 0; idx < n; idx++) allElim[idx] = 'eliminated';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: formattedCells,
        secondaryCells: formatHistogram(),
        secondaryLabel: 'Pass 2 Complete · No Unique Character Found',
        annotations: { Result: 'null' },
      },
      highlights: allElim,
      activeLines: [10],
      explanation: `Complete! Every character in "${input}" repeats — returns null.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 0.3 },
    });
  }

  return steps;
}

export const firstNonRepeatedCharDefinition: AlgorithmDefinition<string, MemoryCellPayload> = {
  id: 'P28',
  slug: 'first-non-repeated-char',
  name: 'First Non-Repeated Character',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Hashing & Sets',
  source: 'repo',
  repoPath: 'Problems/Find-First-Non-Repeated-Char.js',
  stageType: 'memory-cells',
  summary:
    'Tallies character frequencies in Pass 1 and locates the earliest character with count 1 in Pass 2.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(k)',
  },
  code: FIRST_NON_REPEATED_CODE,
  defaultInput: COMPACT_DEFAULT,
  presets: PRESETS,
  parseCustomInput: parseFirstNonRepeatedInput,
  createRandomInput: createRandomFirstNonRepeatedInput,
  generateSteps: generateFirstNonRepeatedSteps,
};
