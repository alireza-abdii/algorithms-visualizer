import { createMetricSnapshot } from '@/algorithms/registry';
import { parseStringSearchCustomInput, type StringSearchInput } from '@/algorithms/searching/kmp';
import type {
  AlgorithmDefinition,
  PointerMarker,
  SemanticVizState,
  StringPatternPayload,
  VisualizationStep,
} from '@/types/visualization';

const BOYER_MOORE_CODE = [
  'const buildBadCharTable = (pattern) => {',
  '  const lastSeen = new Map();',
  '  for (let i = 0; i < pattern.length; i++) {',
  '    lastSeen.set(pattern[i], i);',
  '  }',
  '  return lastSeen;',
  '};',
  '',
  'const boyerMoore = (text, pattern) => {',
  '  const n = text.length, m = pattern.length;',
  '  const badChar = buildBadCharTable(pattern);',
  '  const matches = [];',
  '  let shift = 0;',
  '  while (shift <= n - m) {',
  '    let j = m - 1;',
  '    while (j >= 0 && pattern[j] === text[shift + j]) j--;',
  '    if (j < 0) {',
  '      matches.push(shift);',
  '      shift += shift + m < n ? m - (badChar.get(text[shift + m]) ?? -1) : 1;',
  '    } else {',
  '      shift += Math.max(1, j - (badChar.get(text[shift + j]) ?? -1));',
  '    }',
  '  }',
  '  return matches;',
  '};',
].join('\n');

const DEFAULT_INPUT: StringSearchInput = {
  text: 'HERE IS A SIMPLE EXAMPLE',
  pattern: 'EXAMPLE',
};

export function generateBoyerMooreSteps(
  input: StringSearchInput
): readonly VisualizationStep<StringPatternPayload>[] {
  const { text, pattern } = input;
  const n = text.length;
  const m = pattern.length;
  const steps: VisualizationStep<StringPatternPayload>[] = [];

  if (m === 0 || n < m) {
    return [
      {
        id: 0,
        payload: { kind: 'string-pattern', text, pattern, offset: 0, matchIndices: [] },
        highlights: {},
        activeLines: [14],
        explanation: 'Pattern does not fit within text; return [].',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let stepId = 0;

  const badChar = new Map<string, number>();
  for (let idx = 0; idx < m; idx++) {
    const ch = pattern[idx];
    if (ch !== undefined) {
      badChar.set(ch, idx);
    }
  }

  // Last-seen index per pattern character for auxiliary inspection
  const lastIndexArray = Array.from(pattern).map((ch) => badChar.get(ch) ?? -1);
  const matches: number[] = [];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text,
      pattern,
      offset: 0,
      auxiliaryArray: lastIndexArray,
      auxiliaryLabel: 'Bad-Character Last Seen Index in Pattern (else -1)',
      matchIndices: [],
    },
    highlights: {},
    pointers: [{ id: 'shift', label: 'shift=0', index: 0, tone: 'active' }],
    activeLines: [1, 2, 3, 11, 13],
    explanation: `Preprocess Bad-Character last-occurrence table for "${pattern}", then start right-to-left comparisons at shift = 0.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  let shift = 0;
  while (shift <= n - m) {
    let j = m - 1;

    while (j >= 0) {
      comparisons++;
      const textIdx = shift + j;
      const ti = text[textIdx];
      const pj = pattern[j];
      const matched = ti === pj;

      const highlights: Record<string, SemanticVizState> = {};
      for (let tail = m - 1; tail > j; tail--) {
        highlights[shift + tail] = 'found';
        highlights[`p-${tail}`] = 'found';
      }
      highlights[textIdx] = matched ? 'found' : 'swap';
      highlights[`p-${j}`] = matched ? 'found' : 'swap';

      const pointers: PointerMarker[] = [
        { id: 'shift', label: `s=${shift}`, index: shift, tone: 'active' },
        { id: 'j', label: `j=${j}`, index: textIdx, tone: matched ? 'found' : 'swap' },
      ];

      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: shift,
          auxiliaryArray: lastIndexArray,
          auxiliaryLabel: 'Bad-Character Last Seen Index in Pattern (else -1)',
          matchIndices: [...matches],
        },
        highlights,
        pointers,
        activeLines: [15, 16],
        explanation: matched
          ? `Right-to-left match: pattern[${j}] === text[${textIdx}] ('${ti}') — step left to j = ${j - 1}.`
          : `Mismatch at j=${j}: text[${textIdx}] ('${ti}') !== pattern[${j}] ('${pj}').`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: {
          type: matched ? 'found' : 'compare',
          valueNorm: textIdx / Math.max(1, n - 1),
        },
      });

      if (!matched) {
        break;
      }
      j--;
    }

    if (j < 0) {
      matches.push(shift);
      const nextChar = shift + m < n ? text[shift + m] : undefined;
      const lastPos = nextChar !== undefined ? (badChar.get(nextChar) ?? -1) : -1;
      const leap = shift + m < n ? m - lastPos : 1;

      const hitHighlights: Record<string, SemanticVizState> = {};
      for (let q = 0; q < m; q++) {
        hitHighlights[shift + q] = 'found';
        hitHighlights[`p-${q}`] = 'found';
      }

      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: shift,
          auxiliaryArray: lastIndexArray,
          auxiliaryLabel: 'Bad-Character Last Seen Index in Pattern (else -1)',
          matchIndices: [...matches],
        },
        highlights: hitHighlights,
        pointers: [{ id: 'hit', label: `hit@${shift}`, index: shift, tone: 'found' }],
        activeLines: [17, 18, 19],
        explanation: `Full match at index ${shift}! Advance shift by +${leap} (to ${shift + leap}) using lookahead bad-character rule.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });

      shift += leap;
    } else {
      const bad = text[shift + j] ?? '';
      const lastPos = badChar.get(bad) ?? -1;
      const leap = Math.max(1, j - lastPos);
      const nextShift = shift + leap;

      const leapHighlights: Record<string, SemanticVizState> = {
        [shift + j]: 'pivot',
      };
      if (lastPos >= 0) {
        leapHighlights[`aux-${lastPos}`] = 'pivot';
      }

      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: nextShift <= n - m ? nextShift : shift,
          auxiliaryArray: lastIndexArray,
          auxiliaryLabel: 'Bad-Character Last Seen Index in Pattern (else -1)',
          matchIndices: [...matches],
        },
        highlights: leapHighlights,
        pointers: [
          {
            id: 'jump',
            label: `+${leap}`,
            index: Math.min(n - 1, nextShift <= n - m ? nextShift : shift + j),
            tone: 'pivot',
          },
        ],
        activeLines: [21],
        explanation:
          lastPos === -1
            ? `'${bad}' is absent from "${pattern}" (lastSeen = -1) → skip entire alignment: shift += max(1, ${j} - (-1)) = +${leap} (shift → ${nextShift}).`
            : `Last '${bad}' in "${pattern}" is at index ${lastPos} → align it with text[${shift + j}]: shift += max(1, ${j} - ${lastPos}) = +${leap} (shift → ${nextShift}).`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });

      shift = nextShift;
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text,
      pattern,
      offset: -1,
      auxiliaryArray: lastIndexArray,
      auxiliaryLabel: 'Bad-Character Last Seen Index in Pattern (else -1)',
      matchIndices: [...matches],
    },
    highlights: {},
    activeLines: [24],
    explanation:
      matches.length > 0
        ? `Boyer-Moore complete! Found ${matches.length} occurrence${matches.length === 1 ? '' : 's'} at [${matches.join(', ')}] in only ${comparisons} comparisons.`
        : `Boyer-Moore complete in ${comparisons} comparisons: pattern "${pattern}" not found.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: matches.length > 0 ? 1 : 0.2 },
  });

  return steps;
}

export const boyerMooreDefinition: AlgorithmDefinition<StringSearchInput, StringPatternPayload> = {
  id: 'T05',
  slug: 'boyer-moore',
  name: 'Boyer-Moore String Search',
  category: 'strings',
  subcategory: 'String & Pattern Search',
  source: 'added',
  stageType: 'string-pattern',
  summary:
    'Compares pattern characters right-to-left and leaps past mismatches using the Bad-Character table.',
  complexity: {
    timeBest: 'O(n / m)',
    timeAverage: 'O(n)',
    timeWorst: 'O(nm)',
    space: 'O(Σ)',
  },
  code: BOYER_MOORE_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'textbook-leap',
      label: 'Classic Sublinear Leap ("EXAMPLE")',
      description: 'Textbook example jumping multi-cell gaps across non-matching characters.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'dna-motif',
      label: 'DNA Subsequence ("CCTTTTGC")',
      description: 'Right-to-left scanning across genetic bases with large mismatches skips.',
      data: { text: 'GCTTCTGCTACCTTTTGCGC', pattern: 'CCTTTTGC' },
    },
    {
      id: 'multi-hit',
      label: 'Multiple Matches ("ABC")',
      description: 'Locates repeated pattern matches while skipping unmatched prefixes.',
      data: { text: 'ABAAABCDABCAABC', pattern: 'ABC' },
    },
    {
      id: 'worst-case',
      label: 'Repeated Prefix Stress (O(nm))',
      description: 'Bad-character shift degrades to +1 when all trailing chars match.',
      data: { text: 'aaaaaaaaaa', pattern: 'baaa' },
    },
  ],
  parseCustomInput: parseStringSearchCustomInput,
  createRandomInput: (): StringSearchInput => {
    const alphabet = 'ABCD';
    const text = Array.from(
      { length: 16 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'A'
    ).join('');
    const idx = Math.floor(Math.random() * 10);
    const pattern = text.slice(idx, idx + 4);
    return { text, pattern };
  },
  generateSteps: generateBoyerMooreSteps,
};
