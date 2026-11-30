import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type WordListInput = readonly string[];

const MOST_REPEATED_WORD_CODE = [
  'const findMostRepeatedWord = (words) => {',
  '  const count = {};',
  '  words.forEach((word) => {',
  '    count[word] = (count[word] || 0) + 1;',
  '  });',
  '  let mostWord = null;',
  '  let maxCount = 0;',
  '  for (const word in count) {',
  '    if (count[word] > maxCount) {',
  '      mostWord = word;',
  '      maxCount = count[word];',
  '    }',
  '  }',
  '  return { word: mostWord, count: maxCount };',
  '};',
].join('\n');

const REPO_WORDS: WordListInput = ['apple', 'banana', 'apple', 'orange', 'banana', 'apple'];

const PRESETS: readonly InputPreset<WordListInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (Fruit Words · apple×3)',
    description: 'Exact wordsArray from Find-Most-Repeated-Word.js yielding apple (count 3).',
    data: REPO_WORDS,
  },
  {
    id: 'sentence-tokens',
    label: 'Sentence Stream ("the cat sat on the mat the cat")',
    description: '8-word token stream where "the" reaches maxCount 3.',
    data: ['the', 'cat', 'sat', 'on', 'the', 'mat', 'the', 'cat'],
  },
  {
    id: 'tie-breaker',
    label: 'First Leader Wins Tie ("red blue green blue red")',
    description: 'Strict ">" check preserves earliest key ("red") when "blue" ties at 2.',
    data: ['red', 'blue', 'green', 'blue', 'red'],
  },
];

export function parseMostRepeatedWordInput(raw: string): WordListInput | null {
  const words = raw
    .split(/[,\s]+/)
    .map((w) => w.trim())
    .filter(Boolean);
  if (words.length < 1 || words.length > 18) {
    return null;
  }
  return words;
}

export function createRandomWordListInput(): WordListInput {
  const vocab = ['code', 'node', 'edge', 'tree', 'hash'];
  return Array.from({ length: 8 }, () => vocab[Math.floor(Math.random() * vocab.length)]!);
}

export function generateMostRepeatedWordSteps(
  input: WordListInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const words = [...input];
  const n = words.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  const counts = new Map<string, number>();

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const formatWordBars = (focusWord?: string): string[] =>
    Array.from(counts.entries()).map(([word, cnt]) => {
      const bar = '▮'.repeat(Math.min(6, cnt));
      return word === focusWord ? `▶ ${word}: ${bar} (${cnt})` : `${word}: ${bar} (${cnt})`;
    });

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: words,
      secondaryCells: ['(empty map)'],
      secondaryLabel: 'Pass 1 · Word Frequency Histogram',
      annotations: {
        Phase: 'Pass 1 · Count Words',
        Tokens: n,
      },
    },
    highlights: {},
    activeLines: [2],
    explanation: `Initialize word frequency map count{} for ${n} tokens.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const word = words[i]!;
    arrayAccesses++;
    comparisons++;
    const next = (counts.get(word) ?? 0) + 1;
    counts.set(word, next);

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) {
      highlights[k] = words[k] === word ? 'compare' : 'sorted';
    }
    highlights[i] = next > 1 ? 'swap' : 'active';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: words,
        secondaryCells: formatWordBars(word),
        secondaryLabel: 'Pass 1 · Word Frequency Histogram',
        annotations: {
          Index: i,
          Word: word,
          Count: next,
          Distinct: counts.size,
        },
      },
      highlights,
      pointers: [{ id: 'w', label: `i=${i}`, index: i, tone: next > 1 ? 'swap' : 'active' }],
      activeLines: [3, 4],
      explanation: `Count words[${i}] = "${word}" → count["${word}"] = ${next}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: next > 1 ? 'swap' : 'compare', valueNorm: (i + 1) / Math.max(1, n) },
    });
  }

  let mostWord: string | null = null;
  let maxCount = 0;

  for (const [word, cnt] of counts.entries()) {
    comparisons++;
    const improved = cnt > maxCount;
    if (improved) {
      mostWord = word;
      maxCount = cnt;
    }

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) {
      if (words[k] === mostWord) {
        highlights[k] = 'found';
      } else if (words[k] === word) {
        highlights[k] = 'compare';
      } else {
        highlights[k] = 'eliminated';
      }
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: words,
        ...(mostWord ? { target: `${mostWord} (${maxCount}×)` } : {}),
        secondaryCells: formatWordBars(word),
        secondaryLabel: 'Pass 2 · Leader Comparison (count[word] > maxCount)',
        annotations: {
          CheckWord: `${word} (${cnt})`,
          Leader: mostWord ?? 'none',
          MaxCount: maxCount,
        },
      },
      highlights,
      activeLines: improved ? [9, 10, 11] : [9],
      explanation: improved
        ? `count["${word}"] = ${cnt} > previous max → new leader "${word}" with maxCount = ${maxCount}!`
        : `count["${word}"] = ${cnt} ≤ maxCount (${maxCount}) → leader stays "${mostWord}".`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: improved ? 'found' : 'compare', valueNorm: 0.7 },
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) {
    finalHighlights[k] = words[k] === mostWord ? 'found' : 'eliminated';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: words,
      ...(mostWord ? { target: `${mostWord} (${maxCount}×)` } : {}),
      secondaryCells: formatWordBars(mostWord ?? undefined),
      secondaryLabel: `Winner · '${mostWord}' (${maxCount} occurrences)`,
      annotations: {
        Status: 'Complete',
        MostWord: mostWord ?? 'null',
        MaxCount: maxCount,
      },
    },
    highlights: finalHighlights,
    activeLines: [14],
    explanation: `Complete! Most frequent word is '${mostWord}' with count = ${maxCount}.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const findMostRepeatedWordDefinition: AlgorithmDefinition<WordListInput, MemoryCellPayload> =
  {
    id: 'P31',
    slug: 'find-most-repeated-word',
    name: 'Find Most Repeated Word',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    paradigm: 'Hashing & Sets',
    source: 'repo',
    repoPath: 'Problems/Find-Most-Repeated-Word.js',
    stageType: 'memory-cells',
    summary:
      'Counts word occurrences into a map and identifies the highest-frequency leader token.',
    complexity: {
      timeBest: 'O(n)',
      timeAverage: 'O(n)',
      timeWorst: 'O(n)',
      space: 'O(u)',
    },
    code: MOST_REPEATED_WORD_CODE,
    defaultInput: REPO_WORDS,
    presets: PRESETS,
    parseCustomInput: parseMostRepeatedWordInput,
    createRandomInput: createRandomWordListInput,
    generateSteps: generateMostRepeatedWordSteps,
  };
