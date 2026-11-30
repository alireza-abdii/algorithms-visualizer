import { createMetricSnapshot } from '@/algorithms/registry';
import { parseStringSearchCustomInput, type StringSearchInput } from '@/algorithms/searching/kmp';
import type {
  AlgorithmDefinition,
  SemanticVizState,
  StringPatternPayload,
  VisualizationStep,
} from '@/types/visualization';

const RABIN_KARP_CODE = [
  'const rabinKarp = (text, pattern, prime = 101) => {',
  '  const d = 256, n = text.length, m = pattern.length;',
  '  let pHash = 0, tHash = 0, h = 1;',
  '  for (let i = 0; i < m - 1; i++) h = (h * d) % prime;',
  '  for (let i = 0; i < m; i++) {',
  '    pHash = (d * pHash + pattern.charCodeAt(i)) % prime;',
  '    tHash = (d * tHash + text.charCodeAt(i)) % prime;',
  '  }',
  '',
  '  for (let i = 0; i <= n - m; i++) {',
  '    if (pHash === tHash) {',
  '      let match = true;',
  '      for (let j = 0; j < m; j++) {',
  '        if (text[i + j] !== pattern[j]) { match = false; break; }',
  '      }',
  '      if (match) matches.push(i);',
  '    }',
  '    if (i < n - m) {',
  '      tHash = (d * (tHash - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % prime;',
  '      if (tHash < 0) tHash += prime;',
  '    }',
  '  }',
  '};',
].join('\n');

const DEFAULT_INPUT: StringSearchInput = {
  text: 'ababcabcabc',
  pattern: 'abc',
};

const RADIX_D = 256;
const PRIME_Q = 101;

export function generateRabinKarpSteps(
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
        activeLines: [2],
        explanation: 'Pattern cannot fit inside text; return [].',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let stepId = 0;
  let h = 1;
  let pHash = 0;
  let tHash = 0;

  for (let i = 0; i < m - 1; i++) {
    h = (h * RADIX_D) % PRIME_Q;
  }

  for (let i = 0; i < m; i++) {
    pHash = (RADIX_D * pHash + pattern.charCodeAt(i)) % PRIME_Q;
    tHash = (RADIX_D * tHash + text.charCodeAt(i)) % PRIME_Q;
  }

  const matches: number[] = [];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'string-pattern',
      text,
      pattern,
      offset: 0,
      matchIndices: [],
      hashInfo: { patternHash: pHash, windowHash: tHash, modulus: PRIME_Q },
    },
    highlights: Object.fromEntries(Array.from({ length: m }, (_, k) => [k, 'active' as const])),
    pointers: [{ id: 'win', label: 'i=0', index: 0, tone: 'active' }],
    activeLines: [3, 4, 5, 6, 7],
    explanation: `Compute base multiplier h = 256^${m - 1} mod 101 = ${h}, pattern hash pHash = ${pHash}, initial window hash tHash = ${tHash}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i <= n - m; i++) {
    comparisons++;
    const hashEqual = pHash === tHash;
    const windowHighlights: Record<string, SemanticVizState> = {};
    for (let j = 0; j < m; j++) {
      windowHighlights[i + j] = hashEqual ? 'pivot' : 'compare';
      windowHighlights[`p-${j}`] = hashEqual ? 'pivot' : 'compare';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'string-pattern',
        text,
        pattern,
        offset: i,
        matchIndices: [...matches],
        hashInfo: { patternHash: pHash, windowHash: tHash, modulus: PRIME_Q },
      },
      highlights: windowHighlights,
      pointers: [{ id: 'win', label: `i=${i}`, index: i, tone: hashEqual ? 'pivot' : 'compare' }],
      activeLines: [10, 11],
      explanation: hashEqual
        ? `Window [${i}..${i + m - 1}]: pHash (${pHash}) === tHash (${tHash})! Run exact character verification.`
        : `Window [${i}..${i + m - 1}]: pHash (${pHash}) !== tHash (${tHash}) — fast O(1) hash skip!`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: {
        type: hashEqual ? 'swap' : 'compare',
        valueNorm: n > 1 ? i / Math.max(1, n - m) : 0.5,
      },
    });

    if (hashEqual) {
      let allMatched = true;
      for (let j = 0; j < m; j++) {
        comparisons++;
        const charOk = text[i + j] === pattern[j];
        const verifyHighlights: Record<string, SemanticVizState> = {};
        for (let prev = 0; prev < j; prev++) {
          verifyHighlights[i + prev] = 'found';
          verifyHighlights[`p-${prev}`] = 'found';
        }
        verifyHighlights[i + j] = charOk ? 'found' : 'swap';
        verifyHighlights[`p-${j}`] = charOk ? 'found' : 'swap';

        steps.push({
          id: stepId++,
          payload: {
            kind: 'string-pattern',
            text,
            pattern,
            offset: i,
            matchIndices: [...matches],
            hashInfo: { patternHash: pHash, windowHash: tHash, modulus: PRIME_Q },
          },
          highlights: verifyHighlights,
          pointers: [
            { id: 'win', label: `i=${i}`, index: i, tone: 'active' },
            { id: 'ver', label: `j=${j}`, index: i + j, tone: charOk ? 'found' : 'swap' },
          ],
          activeLines: [13, 14],
          explanation: charOk
            ? `Verify char ${j}: text[${i + j}] ('${text[i + j]}') === pattern[${j}] ('${pattern[j]}').`
            : `Spurious hash collision! Hash ${tHash} matched mod 101, but text[${i + j}] ('${text[i + j]}') !== pattern[${j}] ('${pattern[j]}').`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: {
            type: charOk ? 'found' : 'compare',
            valueNorm: (j + 1) / m,
          },
        });

        if (!charOk) {
          allMatched = false;
          break;
        }
      }

      if (allMatched) {
        matches.push(i);
        const foundHighlights: Record<string, SemanticVizState> = {};
        for (let q = 0; q < m; q++) {
          foundHighlights[i + q] = 'found';
          foundHighlights[`p-${q}`] = 'found';
        }
        steps.push({
          id: stepId++,
          payload: {
            kind: 'string-pattern',
            text,
            pattern,
            offset: i,
            matchIndices: [...matches],
            hashInfo: { patternHash: pHash, windowHash: tHash, modulus: PRIME_Q },
          },
          highlights: foundHighlights,
          pointers: [{ id: 'hit', label: `hit@${i}`, index: i, tone: 'found' }],
          activeLines: [16],
          explanation: `Verified full occurrence at index ${i}! Total matches so far: [${matches.join(', ')}].`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 1 },
        });
      }
    }

    if (i < n - m) {
      const outChar = text[i] ?? '';
      const inChar = text[i + m] ?? '';
      const prevHash = tHash;
      tHash = (RADIX_D * (tHash - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % PRIME_Q;
      if (tHash < 0) {
        tHash += PRIME_Q;
      }

      const rollHighlights: Record<string, SemanticVizState> = {
        [i]: 'eliminated',
        [i + m]: 'active',
      };

      steps.push({
        id: stepId++,
        payload: {
          kind: 'string-pattern',
          text,
          pattern,
          offset: i + 1,
          matchIndices: [...matches],
          hashInfo: { patternHash: pHash, windowHash: tHash, modulus: PRIME_Q },
        },
        highlights: rollHighlights,
        pointers: [{ id: 'win', label: `roll→${i + 1}`, index: i + 1, tone: 'active' }],
        activeLines: [18, 19, 20],
        explanation: `Roll hash in O(1): drop '${outChar}' from ${prevHash}, shift ×256, add '${inChar}' mod 101 → new tHash = ${tHash}.`,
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
      matchIndices: [...matches],
      hashInfo: { patternHash: pHash, windowHash: tHash, modulus: PRIME_Q },
    },
    highlights: {},
    activeLines: [23],
    explanation:
      matches.length > 0
        ? `Rabin-Karp complete! Pattern "${pattern}" found at [${matches.join(', ')}].`
        : `Rabin-Karp complete! No occurrences of "${pattern}" found.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: matches.length > 0 ? 1 : 0.2 },
  });

  return steps;
}

export const rabinKarpDefinition: AlgorithmDefinition<StringSearchInput, StringPatternPayload> = {
  id: 'T02',
  slug: 'rabin-karp',
  name: 'Rabin-Karp Rolling Hash',
  category: 'strings',
  subcategory: 'String & Pattern Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Rabin-Karp.js',
  stageType: 'string-pattern',
  summary:
    'Slides a modular polynomial rolling hash window across text and verifies hash hits character-by-character.',
  complexity: {
    timeBest: 'O(n + m)',
    timeAverage: 'O(n + m)',
    timeWorst: 'O(nm)',
    space: 'O(1)',
  },
  code: RABIN_KARP_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample ("abc")',
      description: 'Default text & pattern from Search-Algorithms/Rabin-Karp.js with two hits.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'spurious-collision',
      label: 'Spurious Hash Collision (mod 101)',
      description:
        'Substring "ds" shares pHash=61 with "bz" mod 101, triggering char check rejection!',
      data: { text: 'abdsbz', pattern: 'bz' },
    },
    {
      id: 'repeating-hits',
      label: 'Overlapping Hits ("aa")',
      description: 'Repeated rolling hash hits across adjacent windows.',
      data: { text: 'baaaab', pattern: 'aa' },
    },
    {
      id: 'no-match',
      label: 'Zero Hash Matches',
      description: 'Every window skips directly via O(1) hash comparison.',
      data: { text: 'algorithmstudio', pattern: 'xyz' },
    },
  ],
  parseCustomInput: parseStringSearchCustomInput,
  createRandomInput: (): StringSearchInput => {
    const alphabet = 'abcd';
    const text = Array.from(
      { length: 12 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'a'
    ).join('');
    const idx = Math.floor(Math.random() * 8);
    const pattern = text.slice(idx, idx + 3);
    return { text, pattern };
  },
  generateSteps: generateRabinKarpSteps,
};
