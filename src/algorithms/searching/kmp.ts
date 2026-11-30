import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  PointerMarker,
  SemanticVizState,
  StringPatternPayload,
  VisualizationStep,
} from '@/types/visualization';

export interface StringSearchInput {
  text: string;
  pattern: string;
}

const KMP_CODE = [
  'const computeLPSArray = (pattern) => {',
  '  const lps = Array(pattern.length).fill(0);',
  '  let length = 0, i = 1;',
  '  while (i < pattern.length) {',
  '    if (pattern[i] === pattern[length]) {',
  '      lps[i++] = ++length;',
  '    } else if (length !== 0) {',
  '      length = lps[length - 1];',
  '    } else {',
  '      lps[i++] = 0;',
  '    }',
  '  }',
  '  return lps;',
  '};',
  '',
  'const KMP = (text, pattern) => {',
  '  const lps = computeLPSArray(pattern);',
  '  let i = 0, j = 0;',
  '  while (i < text.length) {',
  '    if (text[i] === pattern[j]) { i++; j++; }',
  '    if (j === pattern.length) {',
  '      matches.push(i - j);',
  '      j = lps[j - 1];',
  '    } else if (i < text.length && text[i] !== pattern[j]) {',
  '      if (j !== 0) j = lps[j - 1];',
  '      else i++;',
  '    }',
  '  }',
  '};',
].join('\n');

const DEFAULT_INPUT: StringSearchInput = {
  text: 'ababcabcabababd',
  pattern: 'ababd',
};

export function parseStringSearchCustomInput(raw: string): StringSearchInput | null {
  const parts = raw.split('|');
  const text = (parts[0] ?? '').trim();
  const pattern = (parts[1] ?? '').trim();
  if (text.length < 2 || text.length > 36 || pattern.length < 1 || pattern.length > 16) {
    return null;
  }
  return { text, pattern };
}

export function generateKmpSteps(
  input: StringSearchInput
): readonly VisualizationStep<StringPatternPayload>[] {
  const { text, pattern } = input;
  const n = text.length;
  const m = pattern.length;
  const steps: VisualizationStep<StringPatternPayload>[] = [];

  if (m === 0 || n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'string-pattern', text, pattern, offset: 0, matchIndices: [] },
        highlights: {},
        activeLines: [17],
        explanation: 'Text or pattern is empty; no occurrences to match.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let stepId = 0;
  const lps = Array<number>(m).fill(0);
  let length = 0;
  let k = 1;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text,
      pattern,
      offset: -1,
      auxiliaryArray: [...lps],
      auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
    },
    highlights: { 'aux-0': 'sorted' },
    activeLines: [1, 2, 3],
    explanation: `Phase 1 (Preprocessing): allocate lps[${m}] filled with 0s for pattern "${pattern}".`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (k < m) {
    comparisons++;
    const matchedLps = pattern[k] === pattern[length];

    if (matchedLps) {
      length++;
      lps[k] = length;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: -1,
          auxiliaryArray: [...lps],
          auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
        },
        highlights: {
          [`aux-${k}`]: 'found',
          [`aux-${length - 1}`]: 'active',
        },
        activeLines: [4, 5, 6],
        explanation: `LPS: pattern[${k}] ('${pattern[k]}') === pattern[${length - 1}] ('${pattern[length - 1]}') → set lps[${k}] = ${length}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: k / m },
      });
      k++;
    } else if (length !== 0) {
      const prevLen = length;
      length = lps[length - 1] ?? 0;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: -1,
          auxiliaryArray: [...lps],
          auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
        },
        highlights: {
          [`aux-${k}`]: 'compare',
          [`aux-${prevLen - 1}`]: 'pivot',
        },
        activeLines: [7, 8],
        explanation: `LPS mismatch: pattern[${k}] ('${pattern[k]}') !== pattern[${prevLen}] ('${pattern[prevLen]}') → fall back length = lps[${prevLen - 1}] = ${length}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: k / m },
      });
    } else {
      lps[k] = 0;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: -1,
          auxiliaryArray: [...lps],
          auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
        },
        highlights: { [`aux-${k}`]: 'eliminated' },
        activeLines: [9, 10],
        explanation: `LPS mismatch at length = 0 for pattern[${k}] ('${pattern[k]}') → lps[${k}] = 0, advance i.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: k / m },
      });
      k++;
    }
  }

  // Phase 2: KMP zero-backtrack scan
  const matches: number[] = [];
  let i = 0;
  let j = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text,
      pattern,
      offset: 0,
      auxiliaryArray: [...lps],
      auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
      matchIndices: [],
    },
    highlights: {},
    pointers: [{ id: 'i', label: 'i=0', index: 0, tone: 'active' }],
    activeLines: [17, 18],
    explanation: `Phase 2 (KMP Search): LPS = [${lps.join(', ')}] ready. Begin scanning text from i = 0, j = 0.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
  });

  while (i < n) {
    const offset = i - j;
    const ti = text[i];
    const pj = pattern[j];
    comparisons++;
    const matched = ti === pj;

    const highlights: Record<string, SemanticVizState> = {};
    for (let prefix = 0; prefix < j; prefix++) {
      highlights[offset + prefix] = 'active';
      highlights[`p-${prefix}`] = 'active';
    }
    highlights[i] = matched ? 'found' : 'swap';
    highlights[`p-${j}`] = matched ? 'found' : 'swap';

    const pointers: PointerMarker[] = [
      { id: 'i', label: `i=${i}`, index: i, tone: matched ? 'found' : 'compare' },
    ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'string-pattern',
        text,
        pattern,
        offset,
        auxiliaryArray: [...lps],
        auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
        matchIndices: [...matches],
      },
      highlights,
      pointers,
      activeLines: [19, 20],
      explanation: matched
        ? `Match char: text[${i}] ('${ti}') === pattern[${j}] ('${pj}') → advance i=${i + 1}, j=${j + 1}.`
        : `Mismatch: text[${i}] ('${ti}') !== pattern[${j}] ('${pj}').`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: { type: matched ? 'found' : 'compare', valueNorm: n > 1 ? i / (n - 1) : 0.5 },
    });

    if (matched) {
      i++;
      j++;

      if (j === m) {
        const matchStart = i - j;
        matches.push(matchStart);
        const matchHighlights: Record<string, SemanticVizState> = {};
        for (let q = 0; q < m; q++) {
          matchHighlights[matchStart + q] = 'found';
          matchHighlights[`p-${q}`] = 'found';
        }
        const nextJ = lps[j - 1] ?? 0;
        matchHighlights[`aux-${j - 1}`] = 'pivot';

        steps.push({
          id: stepId++,
          payload: {
            kind: 'string-pattern',
            text,
            pattern,
            offset: matchStart,
            auxiliaryArray: [...lps],
            auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
            matchIndices: [...matches],
          },
          highlights: matchHighlights,
          pointers: [{ id: 'hit', label: `hit@${matchStart}`, index: matchStart, tone: 'found' }],
          activeLines: [21, 22, 23],
          explanation: `Full match found at index ${matchStart}! Record hit and shift j = lps[${j - 1}] = ${nextJ} without backtracking i.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 1 },
        });
        j = nextJ;
      }
    } else if (j !== 0) {
      const prevJ = j;
      j = lps[j - 1] ?? 0;
      const newOffset = i - j;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: newOffset,
          auxiliaryArray: [...lps],
          auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
          matchIndices: [...matches],
        },
        highlights: {
          [`aux-${prevJ - 1}`]: 'pivot',
          [i]: 'compare',
          [`p-${j}`]: 'active',
        },
        pointers: [{ id: 'i', label: `i=${i}`, index: i, tone: 'pivot' }],
        activeLines: [24, 25],
        explanation: `Jump pattern shift using lps[${prevJ - 1}] = ${j}: slide pattern offset to ${newOffset} while keeping i = ${i} pinned!`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });
    } else {
      i++;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: i,
          auxiliaryArray: [...lps],
          auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
          matchIndices: [...matches],
        },
        highlights: i < n ? { [i]: 'active' } : {},
        pointers: i < n ? [{ id: 'i', label: `i=${i}`, index: i, tone: 'active' }] : undefined,
        activeLines: [26],
        explanation: `j is 0 at mismatch — advance text cursor i to ${i} and shift pattern to offset ${i}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text,
      pattern,
      offset: -1,
      auxiliaryArray: [...lps],
      auxiliaryLabel: 'LPS Fallback Array (Longest Prefix Suffix)',
      matchIndices: [...matches],
    },
    highlights: {},
    activeLines: [28],
    explanation:
      matches.length > 0
        ? `KMP scan finished! Found ${matches.length} occurrence${matches.length === 1 ? '' : 's'} at index [${matches.join(', ')}].`
        : `KMP scan finished: pattern "${pattern}" did not occur in "${text}".`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: matches.length > 0 ? 1 : 0.2 },
  });

  return steps;
}

export const kmpDefinition: AlgorithmDefinition<StringSearchInput, StringPatternPayload> = {
  id: 'T01',
  slug: 'knuth-morris-pratt',
  name: 'Knuth-Morris-Pratt (KMP)',
  category: 'strings',
  subcategory: 'String & Pattern Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Knuth-Morris-Pratt.js',
  stageType: 'string-pattern',
  summary:
    'Precomputes Longest Prefix Suffix (LPS) fallback shifts to match patterns without backtracking text index.',
  complexity: {
    timeBest: 'O(n + m)',
    timeAverage: 'O(n + m)',
    timeWorst: 'O(n + m)',
    space: 'O(m)',
  },
  code: KMP_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample ("ababd")',
      description: 'Default text & pattern from Search-Algorithms/Knuth-Morris-Pratt.js.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'multi-overlap',
      label: 'Overlapping Hits ("aba")',
      description: 'Shows LPS fallback continuing after an overlapping match at index 0 → 2 → 4.',
      data: { text: 'abababaca', pattern: 'aba' },
    },
    {
      id: 'lps-showcase',
      label: 'Rich Prefix LPS ("aabaaac")',
      description: 'Highlights repeated LPS resets inside computeLPSArray before matching.',
      data: { text: 'aabaacaadaabaabaac', pattern: 'aabaa' },
    },
    {
      id: 'no-match',
      label: 'Pattern Not Found',
      description: 'Completes linear scan without matches while avoiding redundant text re-reads.',
      data: { text: 'ababcabcab', pattern: 'abcd' },
    },
  ],
  parseCustomInput: parseStringSearchCustomInput,
  createRandomInput: (): StringSearchInput => {
    const alphabet = 'abc';
    const text = Array.from(
      { length: 14 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'a'
    ).join('');
    const sliceStart = Math.floor(Math.random() * 8);
    const pattern = text.slice(sliceStart, sliceStart + 4);
    return { text, pattern };
  },
  generateSteps: generateKmpSteps,
};
