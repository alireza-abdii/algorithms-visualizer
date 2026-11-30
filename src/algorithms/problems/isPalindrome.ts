import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const IS_PALINDROME_CODE = [
  'const isPalindrome = (str) => {',
  '  const cleanedStr = str.toLowerCase().replace(/[^a-z0-9]/g, "");',
  '  const reversedStr = cleanedStr.split("").reverse().join("");',
  '  let left = 0, right = cleanedStr.length - 1;',
  '  while (left < right) {',
  '    if (cleanedStr[left] !== cleanedStr[right]) return false;',
  '    left++;',
  '    right--;',
  '  }',
  '  return cleanedStr === reversedStr;',
  '};',
].join('\n');

const PRESETS: readonly InputPreset<string>[] = [
  {
    id: 'repo-panama',
    label: 'Repo Sample 3 ("A man, a plan, a canal: Panama")',
    description:
      'Punctuation & casing normalized before converging symmetric pointers confirm true.',
    data: 'A man, a plan, a canal: Panama',
  },
  {
    id: 'repo-madam',
    label: 'Repo Sample 1 ("madam" → true)',
    description: 'Odd-length palindrome converging cleanly at center character "d".',
    data: 'madam',
  },
  {
    id: 'repo-hello',
    label: 'Repo Sample 2 ("hello" → false)',
    description: 'Immediate mismatch on outer pair h ≠ o halts verification.',
    data: 'hello',
  },
  {
    id: 'race-a-car',
    label: 'Normalized Mismatch ("race a car" → false)',
    description: 'Normalizes to "raceacar", passes r==r, a==a, c==c, then fails on e ≠ a.',
    data: 'race a car',
  },
];

export function parsePalindromeInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 1 || trimmed.length > 48) {
    return null;
  }
  return trimmed;
}

export function createRandomPalindromeInput(): string {
  const words = ['level', 'radar', 'rotor', 'kayak', 'algorithm', 'racecar', 'civic', 'studio'];
  return words[Math.floor(Math.random() * words.length)]!;
}

export function generatePalindromeSteps(
  input: string
): readonly VisualizationStep<MemoryCellPayload>[] {
  const rawChars = input.split('').map((c) => (c === ' ' ? '␣' : c));
  const cleaned = input.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanChars = cleaned.split('');
  const reversedChars = [...cleanChars].reverse();
  const n = cleanChars.length;

  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: rawChars,
      annotations: {
        Phase: 'Raw Input',
        Length: rawChars.length,
      },
    },
    highlights: {},
    activeLines: [1],
    explanation: `Raw input "${input}" (${rawChars.length} chars) prior to alphanumeric regex normalization.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (n === 0) {
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: ['(empty)'],
        annotations: {
          Normalized: '""',
          Result: 'true',
        },
      },
      highlights: { 0: 'found' },
      activeLines: [2, 10],
      explanation: `Normalized string is empty — trivially a palindrome (returns true).`,
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: cleanChars,
      secondaryCells: reversedChars,
      secondaryLabel: `Reversed Mirror: "${reversedChars.join('')}"`,
      annotations: {
        CleanedLen: n,
        Reversed: reversedChars.join(''),
      },
    },
    highlights: Object.fromEntries(cleanChars.map((_, idx) => [idx, 'active' as SemanticVizState])),
    activeLines: [2, 3],
    explanation: `Strip non-alphanumeric chars and lowercase → "${cleaned}" (${n} chars). Compare mirrored characters.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  let left = 0;
  let right = n - 1;
  const verifiedIndices = new Set<number>();
  let isPal = true;

  while (left < right) {
    const lc = cleanChars[left]!;
    const rc = cleanChars[right]!;
    comparisons++;
    arrayAccesses += 2;
    const match = lc === rc;

    const highlights: Record<number, SemanticVizState> = {};
    for (const idx of verifiedIndices) {
      highlights[idx] = 'sorted';
    }
    highlights[left] = match ? 'found' : 'swap';
    highlights[right] = match ? 'found' : 'swap';

    const pointers: PointerMarker[] = [
      { id: 'L', label: `L=${left}`, index: left, tone: match ? 'found' : 'swap' },
      { id: 'R', label: `R=${right}`, index: right, tone: match ? 'found' : 'swap' },
    ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: cleanChars,
        windowRange: [left, right],
        secondaryCells: reversedChars,
        secondaryLabel: `Reversed Mirror ("${reversedChars.join('')}")`,
        annotations: {
          LeftChar: `'${lc}'`,
          RightChar: `'${rc}'`,
          Status: match ? 'Match' : 'Mismatch',
        },
      },
      highlights,
      pointers,
      activeLines: match ? [5, 6, 7, 8] : [5, 6],
      explanation: match
        ? `Compare cleaned[${left}] ('${lc}') === cleaned[${right}] ('${rc}') → mirror match! Advance inward.`
        : `Mismatch! cleaned[${left}] ('${lc}') ≠ cleaned[${right}] ('${rc}') → returns false.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: match ? 'found' : 'swap',
        valueNorm: (left + 1) / Math.max(1, Math.ceil(n / 2)),
      },
    });

    if (!match) {
      isPal = false;
      break;
    }

    verifiedIndices.add(left);
    verifiedIndices.add(right);
    left++;
    right--;
  }

  if (isPal) {
    const finalHighlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) finalHighlights[k] = 'found';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: cleanChars,
        secondaryCells: reversedChars,
        secondaryLabel: `Palindrome Verified: "${cleaned}" === "${reversedChars.join('')}"`,
        annotations: {
          Verdict: 'TRUE (Palindrome)',
          Length: n,
        },
      },
      highlights: finalHighlights,
      activeLines: [10],
      explanation: `Complete! "${input}" is a valid palindrome (cleaned === reversed).`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
  } else {
    const failHighlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) {
      failHighlights[k] = k === left || k === right ? 'swap' : 'eliminated';
    }
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: cleanChars,
        secondaryCells: reversedChars,
        secondaryLabel: `Not a Palindrome: mismatch at indices (${left}, ${right})`,
        annotations: {
          Verdict: 'FALSE',
          Conflict: `'${cleanChars[left]}' ≠ '${cleanChars[right]}'`,
        },
      },
      highlights: failHighlights,
      pointers: [
        { id: 'L', label: `L=${left}`, index: left, tone: 'swap' },
        { id: 'R', label: `R=${right}`, index: right, tone: 'swap' },
      ],
      activeLines: [6],
      explanation: `Complete! "${input}" is NOT a palindrome (mismatch at positions ${left} and ${right}).`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 0.35 },
    });
  }

  return steps;
}

export const isPalindromeDefinition: AlgorithmDefinition<string, MemoryCellPayload> = {
  id: 'P33',
  slug: 'is-palindrome',
  name: 'Palindrome Verifier',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Two-Pointers',
  source: 'repo',
  repoPath: 'Problems/isPalindrome.js',
  stageType: 'memory-cells',
  summary:
    'Normalizes alphanumeric characters and verifies forward vs mirrored symmetry across the string.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: IS_PALINDROME_CODE,
  defaultInput: 'A man, a plan, a canal: Panama',
  presets: PRESETS,
  parseCustomInput: parsePalindromeInput,
  createRandomInput: createRandomPalindromeInput,
  generateSteps: generatePalindromeSteps,
};
