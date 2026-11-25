import { createMetricSnapshot } from '@/algorithms/registry';
import {
  parseStringSearchCustomInput,
  type StringSearchInput,
} from '@/algorithms/searching/kmp';
import type {
  AlgorithmDefinition,
  PointerMarker,
  SemanticVizState,
  StringPatternPayload,
  VisualizationStep,
} from '@/types/visualization';

const Z_ALGORITHM_CODE = [
  'const buildZArray = (s) => {',
  '  const n = s.length, z = Array(n).fill(0);',
  '  let left = 0, right = 0;',
  '  for (let i = 1; i < n; i++) {',
  '    if (i <= right) z[i] = Math.min(right - i + 1, z[i - left]);',
  '    while (i + z[i] < n && s[z[i]] === s[i + z[i]]) z[i]++;',
  '    if (i + z[i] - 1 > right) {',
  '      left = i;',
  '      right = i + z[i] - 1;',
  '    }',
  '  }',
  '  return z;',
  '};',
  '',
  'const zAlgorithm = (text, pattern) => {',
  '  const concat = pattern + "$" + text;',
  '  const z = buildZArray(concat);',
  '  const matches = [];',
  '  for (let i = pattern.length + 1; i < z.length; i++) {',
  '    if (z[i] === pattern.length) matches.push(i - pattern.length - 1);',
  '  }',
  '  return matches;',
  '};',
].join('\n');

const DEFAULT_INPUT: StringSearchInput = {
  text: 'ababcababcabc',
  pattern: 'abc',
};

export function generateZAlgorithmSteps(
  input: StringSearchInput
): readonly VisualizationStep<StringPatternPayload>[] {
  const { text, pattern } = input;
  const m = pattern.length;
  const concat = `${pattern}$${text}`;
  const totalLen = concat.length;
  const steps: VisualizationStep<StringPatternPayload>[] = [];

  if (m === 0 || text.length === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'string-pattern', text, pattern, offset: 0, matchIndices: [] },
        highlights: {},
        activeLines: [16],
        explanation: 'Pattern or text is empty; no Z-array matches.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const z = Array<number>(totalLen).fill(0);
  let left = 0;
  let right = 0;
  let comparisons = 0;
  let stepId = 0;

  const baseHighlights = (): Record<string, SemanticVizState> => ({
    [m]: 'pivot',
    'aux-0': 'sorted',
  });

  const buildPointers = (i: number, l: number, r: number): PointerMarker[] => {
    const pointers: PointerMarker[] = [{ id: 'i', label: 'i', index: i, tone: 'active' }];
    if (r > 0) {
      pointers.push({ id: 'L', label: 'L', index: l, tone: 'pivot' });
      pointers.push({ id: 'R', label: 'R', index: r, tone: 'pivot' });
    }
    return pointers;
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text: concat,
      pattern,
      offset: -1,
      auxiliaryArray: [...z],
      auxiliaryLabel: 'Z-Array over pattern + "$" + text',
      matchIndices: [],
    },
    highlights: baseHighlights(),
    activeLines: [1, 2, 3, 16],
    explanation: `Concatenate pattern + "$" + text = "${concat}" (sentinel '$' at index ${m} stops prefixes crossing into text).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 1; i < totalLen; i++) {
    if (i === m) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text: concat,
          pattern,
          offset: -1,
          auxiliaryArray: [...z],
          auxiliaryLabel: 'Z-Array over pattern + "$" + text',
          ...(right >= left && right > 0 ? { zBox: [left, right] as const } : {}),
          matchIndices: [],
        },
        highlights: { ...baseHighlights(), [i]: 'pivot', [`aux-${i}`]: 'eliminated' },
        pointers: buildPointers(i, left, right),
        activeLines: [4, 6],
        explanation: `Sentinel '$' at index ${i} never matches any pattern character → Z[${i}] = 0.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });
      continue;
    }

    if (i <= right) {
      const mirrored = z[i - left] ?? 0;
      const cap = right - i + 1;
      z[i] = Math.min(cap, mirrored);

      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text: concat,
          pattern,
          offset: -1,
          auxiliaryArray: [...z],
          auxiliaryLabel: 'Z-Array over pattern + "$" + text',
          zBox: [left, right],
          matchIndices: [],
        },
        highlights: {
          ...baseHighlights(),
          [i]: 'active',
          [i - left]: 'pivot',
          [`aux-${i}`]: 'active',
          [`aux-${i - left}`]: 'pivot',
        },
        pointers: buildPointers(i, left, right),
        activeLines: [5],
        explanation: `i (${i}) sits inside Z-box [${left}..${right}]: initialize Z[${i}] = min(R - i + 1 = ${cap}, Z[${i - left}] = ${mirrored}) = ${z[i]}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: i / totalLen },
      });
    }

    let expanded = false;
    while (i + (z[i] ?? 0) < totalLen && concat[z[i] ?? 0] === concat[i + (z[i] ?? 0)]) {
      const curZ = z[i] ?? 0;
      comparisons++;
      z[i] = curZ + 1;
      expanded = true;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text: concat,
          pattern,
          offset: -1,
          auxiliaryArray: [...z],
          auxiliaryLabel: 'Z-Array over pattern + "$" + text',
          ...(right >= left && right > 0 ? { zBox: [left, right] as const } : {}),
          matchIndices: [],
        },
        highlights: {
          ...baseHighlights(),
          [curZ]: 'found',
          [i + curZ]: 'found',
          [`aux-${i}`]: 'found',
        },
        pointers: buildPointers(i, left, right),
        activeLines: [6],
        explanation: `Expand from i=${i}: s[${curZ}] === s[${i + curZ}] ('${concat[curZ]}') → increment Z[${i}] to ${z[i]}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: i / totalLen },
      });
    }

    if (!expanded && i + (z[i] ?? 0) < totalLen) {
      const curZ = z[i] ?? 0;
      comparisons++;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text: concat,
          pattern,
          offset: -1,
          auxiliaryArray: [...z],
          auxiliaryLabel: 'Z-Array over pattern + "$" + text',
          ...(right >= left && right > 0 ? { zBox: [left, right] as const } : {}),
          matchIndices: [],
        },
        highlights: {
          ...baseHighlights(),
          [curZ]: 'compare',
          [i + curZ]: 'compare',
          [`aux-${i}`]: 'compare',
        },
        pointers: buildPointers(i, left, right),
        activeLines: [6],
        explanation: `Mismatch at offset ${curZ}: s[${curZ}] ('${concat[curZ]}') !== s[${i + curZ}] ('${concat[i + curZ]}') → final Z[${i}] = ${curZ}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: i / totalLen },
      });
    }

    const curZ = z[i] ?? 0;
    if (i + curZ - 1 > right) {
      left = i;
      right = i + curZ - 1;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text: concat,
          pattern,
          offset: -1,
          auxiliaryArray: [...z],
          auxiliaryLabel: 'Z-Array over pattern + "$" + text',
          zBox: [left, right],
          matchIndices: [],
        },
        highlights: {
          ...baseHighlights(),
          [`aux-${i}`]: 'pivot',
        },
        pointers: buildPointers(i, left, right),
        activeLines: [7, 8, 9],
        explanation: `Z-box extends past previous right bound → update active Z-box to [${left}..${right}].`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });
    }
  }

  // Extract pattern occurrences where z[i] === m (translating concat index back to original text indices)
  const concatMatches: number[] = [];
  const textMatches: number[] = [];
  const finalHighlights: Record<string, SemanticVizState> = { ...baseHighlights() };
  for (let i = m + 1; i < totalLen; i++) {
    if (z[i] === m) {
      concatMatches.push(i);
      textMatches.push(i - m - 1);
      finalHighlights[`aux-${i}`] = 'found';
      for (let q = 0; q < m; q++) {
        finalHighlights[i + q] = 'found';
      }
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text: concat,
      pattern,
      offset: -1,
      auxiliaryArray: [...z],
      auxiliaryLabel: 'Z-Array over pattern + "$" + text',
      ...(right >= left && right > 0 ? { zBox: [left, right] as const } : {}),
      matchIndices: concatMatches,
    },
    highlights: finalHighlights,
    activeLines: [19, 20, 22],
    explanation:
      textMatches.length > 0
        ? `Extract matches where Z[i] === ${m}: concat indices [${concatMatches.join(', ')}] map to original text indices [${textMatches.join(', ')}]!`
        : `Z-Algorithm complete: no index after '$' reached Z[i] === ${m}.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: textMatches.length > 0 ? 1 : 0.2 },
  });

  return steps;
}

export const zAlgorithmDefinition: AlgorithmDefinition<StringSearchInput, StringPatternPayload> = {
  id: 'T03',
  slug: 'z-algorithm',
  name: 'Z-Algorithm',
  category: 'searching',
  subcategory: 'String & Pattern Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Z-Algorithm.js',
  stageType: 'string-pattern',
  summary:
    'Maintains a [left, right] Z-box over pattern + "$" + text to detect exact matches in linear time.',
  complexity: {
    timeBest: 'O(n + m)',
    timeAverage: 'O(n + m)',
    timeWorst: 'O(n + m)',
    space: 'O(n + m)',
  },
  code: Z_ALGORITHM_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample ("abc")',
      description: 'Default text & pattern from Search-Algorithms/Z-Algorithm.js.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'overlapping',
      label: 'Z-Box Reuse ("aba")',
      description: 'Repeated "aba" blocks exercise i <= right Z-box prefix copying.',
      data: { text: 'abababa', pattern: 'aba' },
    },
    {
      id: 'all-same',
      label: 'Maximal Expansion ("aaa")',
      description: 'All-equal characters maximize every Z-box extension.',
      data: { text: 'aaaaaa', pattern: 'aaa' },
    },
    {
      id: 'no-match',
      label: 'Pattern Missing',
      description: 'No Z-value reaches pattern length after the "$" sentinel.',
      data: { text: 'abacabad', pattern: 'xyz' },
    },
  ],
  parseCustomInput: parseStringSearchCustomInput,
  createRandomInput: (): StringSearchInput => {
    const alphabet = 'ab';
    const text = Array.from(
      { length: 10 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'a'
    ).join('');
    const idx = Math.floor(Math.random() * 6);
    const pattern = text.slice(idx, idx + 3);
    return { text, pattern };
  },
  generateSteps: generateZAlgorithmSteps,
};
