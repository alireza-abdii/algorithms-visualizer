import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const LONGEST_UNIQUE_CODE = [
  'const lengthOfLongestSubstring = (s) => {',
  '  const windowSet = new Set();',
  '  let left = 0, maxLen = 0, bestStart = 0;',
  '  for (let right = 0; right < s.length; right++) {',
  '    while (windowSet.has(s[right])) {',
  '      windowSet.delete(s[left]);',
  '      left++;',
  '    }',
  '    windowSet.add(s[right]);',
  '    if (right - left + 1 > maxLen) {',
  '      maxLen = right - left + 1; bestStart = left;',
  '    }',
  '  }',
  '  return { maxLen, slice: s.slice(bestStart, bestStart + maxLen) };',
  '};',
].join('\n');

const PRESETS: readonly InputPreset<string>[] = [
  {
    id: 'abcabcbb',
    label: 'Classic Interleaved ("abcabcbb" → 3)',
    description: 'Optimal substring "abc" (len 3); slides cleanly past repeated prefixes.',
    data: 'abcabcbb',
  },
  {
    id: 'pwwkew',
    label: 'Non-Prefix Winner ("pwwkew" → 3)',
    description: 'Resets past duplicate "w" to capture "wke" (len 3).',
    data: 'pwwkew',
  },
  {
    id: 'dvdf',
    label: 'Single-Step Eviction ("dvdf" → 3)',
    description: 'Second "d" only evicts the first "d" at index 0, keeping "v" to grow "vdf".',
    data: 'dvdf',
  },
  {
    id: 'bbbbb',
    label: 'All Identical ("bbbbb" → 1)',
    description: 'Every character contracts the window back to size 1.',
    data: 'bbbbb',
  },
];

export function parseLongestUniqueInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 1 || trimmed.length > 24) {
    return null;
  }
  return trimmed;
}

export function createRandomLongestUniqueInput(): string {
  const chars = 'abcde';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]!).join(
    ''
  );
}

export function generateLongestUniqueSteps(
  input: string
): readonly VisualizationStep<MemoryCellPayload>[] {
  const chars = input.split('');
  const n = chars.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'memory-cells', cells: [] },
        highlights: {},
        activeLines: [14],
        explanation: 'Empty string has longest unique substring length 0.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const windowSet = new Set<string>();
  let left = 0;
  let maxLen = 0;
  let bestStart = 0;
  let bestEnd = 0;

  let comparisons = 0;
  let swaps = 0; // window contractions
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: chars,
      secondaryCells: ['(empty windowSet)'],
      secondaryLabel: 'Active Window Characters (Set)',
      annotations: {
        left: 0,
        maxLen: 0,
      },
    },
    highlights: {},
    activeLines: [2, 3],
    explanation: `Initialize empty windowSet, left = 0, maxLen = 0 for "${input}".`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let right = 0; right < n; right++) {
    const ch = chars[right]!;
    arrayAccesses++;

    while (windowSet.has(ch)) {
      comparisons++;
      const leaving = chars[left]!;
      windowSet.delete(leaving);
      swaps++;

      const shrinkHighlights: Record<number, SemanticVizState> = {};
      for (let k = 0; k < n; k++) {
        if (k === right) shrinkHighlights[k] = 'compare';
        else if (k === left) shrinkHighlights[k] = 'swap';
        else if (k > left && k < right) shrinkHighlights[k] = 'active';
        else shrinkHighlights[k] = 'eliminated';
      }

      const pointers: PointerMarker[] = [
        { id: 'L', label: `L=${left} (drop '${leaving}')`, index: left, tone: 'swap' },
        { id: 'R', label: `R=${right} (dup '${ch}')`, index: right, tone: 'compare' },
      ];

      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: chars,
          windowRange: [left, right],
          secondaryCells: windowSet.size > 0 ? Array.from(windowSet) : ['(empty)'],
          secondaryLabel: 'Active Window Set (Shrinking Left Edge)',
          annotations: {
            Conflict: `'${ch}' already in Set`,
            Removed: `'${leaving}' @${left}`,
            Best: `"${input.slice(bestStart, bestEnd + 1)}" (${maxLen})`,
          },
        },
        highlights: shrinkHighlights,
        pointers,
        activeLines: [5, 6, 7],
        explanation: `Duplicate '${ch}' at right=${right}! Evict left char '${leaving}' (idx ${left}) and increment left → ${left + 1}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: (right + 1) / Math.max(1, n) },
      });

      left++;
    }

    comparisons++;
    windowSet.add(ch);
    const curLen = right - left + 1;
    const isNewBest = curLen > maxLen;
    if (isNewBest) {
      maxLen = curLen;
      bestStart = left;
      bestEnd = right;
    }

    const expandHighlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) {
      if (k >= left && k <= right) {
        expandHighlights[k] = isNewBest ? 'found' : 'active';
      } else {
        expandHighlights[k] = 'eliminated';
      }
    }

    const pointers: PointerMarker[] =
      left === right
        ? [{ id: 'LR', label: `L=R=${left}`, index: left, tone: isNewBest ? 'found' : 'active' }]
        : [
            { id: 'L', label: `L=${left}`, index: left, tone: 'active' },
            { id: 'R', label: `R=${right}`, index: right, tone: isNewBest ? 'found' : 'active' },
          ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: chars,
        windowRange: [left, right],
        secondaryCells: Array.from(windowSet),
        secondaryLabel: `Active Unique Slice "${input.slice(left, right + 1)}" (len ${curLen})`,
        annotations: {
          Window: `[${left}..${right}]`,
          CurLen: curLen,
          BestLen: maxLen,
          BestSlice: `"${input.slice(bestStart, bestEnd + 1)}"`,
        },
      },
      highlights: expandHighlights,
      pointers,
      activeLines: isNewBest ? [9, 10, 11] : [9],
      explanation: isNewBest
        ? `Add '${ch}' → unique window [${left}..${right}] = "${input.slice(left, right + 1)}" sets new maxLen = ${maxLen}!`
        : `Add '${ch}' → unique window [${left}..${right}] (len ${curLen} ≤ maxLen ${maxLen}).`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: isNewBest ? 'found' : 'compare', valueNorm: curLen / Math.max(1, n) },
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) {
    finalHighlights[k] = k >= bestStart && k <= bestEnd ? 'found' : 'eliminated';
  }

  const winningSlice = input.slice(bestStart, bestEnd + 1);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: chars,
      windowRange: [bestStart, bestEnd],
      target: `${winningSlice} (${maxLen})`,
      secondaryCells: winningSlice.split(''),
      secondaryLabel: `Longest Unique Substring: "${winningSlice}" (length ${maxLen})`,
      annotations: {
        Status: 'Complete',
        MaxLen: maxLen,
        Slice: `"${winningSlice}"`,
      },
    },
    highlights: finalHighlights,
    pointers:
      bestStart === bestEnd
        ? [{ id: 'best', label: `best [${bestStart}]`, index: bestStart, tone: 'found' }]
        : [
            { id: 'bestL', label: 'bestL', index: bestStart, tone: 'found' },
            { id: 'bestR', label: 'bestR', index: bestEnd, tone: 'found' },
          ],
    activeLines: [14],
    explanation: `Complete! Longest substring without repeating characters is "${winningSlice}" ([${bestStart}..${bestEnd}], length = ${maxLen}).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const longestUniqueSubstringDefinition: AlgorithmDefinition<string, MemoryCellPayload> = {
  id: 'P34',
  slug: 'longest-unique-substring',
  name: 'Longest Unique Substring (Sliding Window)',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Sliding Window',
  source: 'added',
  stageType: 'memory-cells',
  summary: 'Expands and contracts an elastic [left..right] sliding window over unique characters.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(min(n, Σ))',
  },
  code: LONGEST_UNIQUE_CODE,
  defaultInput: 'abcabcbb',
  presets: PRESETS,
  parseCustomInput: parseLongestUniqueInput,
  createRandomInput: createRandomLongestUniqueInput,
  generateSteps: generateLongestUniqueSteps,
};
