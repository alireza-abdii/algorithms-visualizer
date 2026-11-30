import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface LcsInput {
  str1: string;
  str2: string;
}

const LCS_CODE = [
  'const lcsLength = (str1, str2) => {',
  '  const m = str1.length, n = str2.length;',
  '  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));',
  '',
  '  for (let i = 1; i <= m; i++) {',
  '    for (let j = 1; j <= n; j++) {',
  '      if (str1[i - 1] === str2[j - 1]) {',
  '        dp[i][j] = dp[i - 1][j - 1] + 1;',
  '      } else {',
  '        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);',
  '      }',
  '    }',
  '  }',
  '  let lcs = "", i = m, j = n;',
  '  while (i > 0 && j > 0) {',
  '    if (str1[i - 1] === str2[j - 1]) { lcs = str1[i - 1] + lcs; i--; j--; }',
  '    else if (dp[i - 1][j] > dp[i][j - 1]) i--;',
  '    else j--;',
  '  }',
  '  return { length: dp[m][n], lcs };',
  '};',
].join('\n');

const DEFAULT_INPUT: LcsInput = {
  str1: '101001',
  str2: '01010',
};

const LCS_PRESETS: readonly InputPreset<LcsInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Binary Strings ("101001" vs "01010")',
    description: 'Exact binary pair from Problems/LCS-Length.js producing LCS length 4.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'dna-motifs',
    label: 'DNA Subsequence ("AGGTAB" vs "GXTXAYB")',
    description: 'Classic CLRS bio-sequence pairing yielding "GTAB" (length 4).',
    data: { str1: 'AGGTAB', str2: 'GXTXAYB' },
  },
  {
    id: 'clrs-abc',
    label: 'Alphabet Pair ("ABCBDAB" vs "BDCABA")',
    description: 'Demonstrates tie-breaking up vs left branches yielding length 4.',
    data: { str1: 'ABCBDAB', str2: 'BDCABA' },
  },
  {
    id: 'disjoint',
    label: 'Disjoint Strings ("ACE" vs "BDF")',
    description: 'Zero matching characters; entire DP matrix remains 0.',
    data: { str1: 'ACE', str2: 'BDF' },
  },
];

export function parseLcsCustomInput(raw: string): LcsInput | null {
  const parts = raw.split('|').map((s) => s.trim());
  const str1 = (parts[0] ?? '').slice(0, 9);
  const str2 = (parts[1] ?? '').slice(0, 9);
  if (str1.length < 1 || str2.length < 1) {
    return null;
  }
  return { str1, str2 };
}

export function generateLcsSteps(input: LcsInput): readonly VisualizationStep<MatrixGridPayload>[] {
  const s1 = input.str1.slice(0, 9);
  const s2 = input.str2.slice(0, 9);
  const m = s1.length;
  const n = s2.length;
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  const arrows: Record<string, 'diag' | 'up' | 'left'> = {};
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const makePayload = (
    cellStates: Record<string, SemanticVizState>,
    summary: Record<string, string | number>
  ): MatrixGridPayload => {
    const table: MatrixTableItem = {
      id: 'lcs-dp',
      label: `LCS Table dp[i][j] ("${s1}" × "${s2}")`,
      rowHeaders: ['∅', ...Array.from(s1)],
      colHeaders: ['∅', ...Array.from(s2)],
      cells: dp.map((row) => [...row]),
      cellStates,
      arrows: { ...arrows },
    };
    return {
      kind: 'matrix-grid',
      tables: [table],
      summary,
    };
  };

  steps.push({
    id: stepId++,
    payload: makePayload(
      Object.fromEntries([
        ...Array.from({ length: m + 1 }, (_, i) => [`${i},0`, 'sorted' as const]),
        ...Array.from({ length: n + 1 }, (_, j) => [`0,${j}`, 'sorted' as const]),
      ]),
      { m, n, phase: 'init' }
    ),
    highlights: {},
    activeLines: [1, 2, 3],
    explanation: `Allocate (${m + 1})×(${n + 1}) LCS DP grid with 0-seeded empty-prefix row and column.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const ch1 = s1[i - 1] ?? '';
      const ch2 = s2[j - 1] ?? '';
      comparisons++;
      arrayAccesses += 2;
      const matched = ch1 === ch2;

      if (matched) {
        const diag = dp[i - 1]?.[j - 1] ?? 0;
        dp[i]![j] = diag + 1;
        arrows[`${i},${j}`] = 'diag';

        steps.push({
          id: stepId++,
          payload: makePayload(
            {
              [`${i - 1},${j - 1}`]: 'pivot',
              [`${i},${j}`]: 'found',
            },
            {
              compare: `'${ch1}' === '${ch2}'`,
              rule: `1 + dp[${i - 1}][${j - 1}] = ${dp[i]![j]}`,
            }
          ),
          highlights: {},
          activeLines: [7, 8],
          explanation: `Match s1[${i - 1}] === s2[${j - 1}] ('${ch1}'): dp[${i}][${j}] = 1 + dp[${i - 1}][${j - 1}] (${diag}) = ${dp[i]![j]} (↖).`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: i / m },
        });
      } else {
        const up = dp[i - 1]?.[j] ?? 0;
        const left = dp[i]?.[j - 1] ?? 0;
        dp[i]![j] = Math.max(up, left);
        arrows[`${i},${j}`] = up > left ? 'up' : 'left';

        steps.push({
          id: stepId++,
          payload: makePayload(
            {
              [`${i - 1},${j}`]: up > left ? 'active' : 'compare',
              [`${i},${j - 1}`]: left >= up ? 'active' : 'compare',
              [`${i},${j}`]: 'compare',
            },
            {
              compare: `'${ch1}' !== '${ch2}'`,
              rule: `max(${up}, ${left}) = ${dp[i]![j]}`,
            }
          ),
          highlights: {},
          activeLines: [9, 10],
          explanation: `Mismatch '${ch1}' !== '${ch2}': take max(up=${up}, left=${left}) = ${dp[i]![j]} (${up > left ? '↑' : '←'}).`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      }
    }
  }

  // Traceback phase
  let lcs = '';
  let i = m;
  let j = n;
  const traceStates: Record<string, SemanticVizState> = {};

  while (i > 0 && j > 0) {
    const ch1 = s1[i - 1] ?? '';
    const ch2 = s2[j - 1] ?? '';
    comparisons++;
    arrayAccesses += 2;

    if (ch1 === ch2) {
      lcs = ch1 + lcs;
      traceStates[`${i},${j}`] = 'found';
      steps.push({
        id: stepId++,
        payload: makePayload(
          { ...traceStates },
          { phase: 'traceback', matchedChar: ch1, lcsSoFar: `"${lcs}"` }
        ),
        highlights: {},
        activeLines: [15, 16],
        explanation: `Traceback (${i},${j}): '${ch1}' matches! Prepend '${ch1}' → lcs = "${lcs}", move diagonally ↖ to (${i - 1},${j - 1}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: 0.85 },
      });
      i--;
      j--;
    } else if ((dp[i - 1]?.[j] ?? 0) > (dp[i]?.[j - 1] ?? 0)) {
      traceStates[`${i},${j}`] = 'pivot';
      steps.push({
        id: stepId++,
        payload: makePayload(
          { ...traceStates },
          { phase: 'traceback', move: '↑ up', lcsSoFar: `"${lcs}"` }
        ),
        highlights: {},
        activeLines: [17],
        explanation: `Traceback (${i},${j}): dp[${i - 1}][${j}] > dp[${i}][${j - 1}] — step up ↑ to (${i - 1},${j}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
      i--;
    } else {
      traceStates[`${i},${j}`] = 'pivot';
      steps.push({
        id: stepId++,
        payload: makePayload(
          { ...traceStates },
          { phase: 'traceback', move: '← left', lcsSoFar: `"${lcs}"` }
        ),
        highlights: {},
        activeLines: [18],
        explanation: `Traceback (${i},${j}): step left ← to (${i},${j - 1}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
      j--;
    }
  }

  steps.push({
    id: stepId++,
    payload: makePayload(
      { ...traceStates, [`${m},${n}`]: traceStates[`${m},${n}`] ?? 'found' },
      { length: dp[m]?.[n] ?? 0, lcs: lcs ? `"${lcs}"` : '""' }
    ),
    highlights: {},
    activeLines: [20],
    explanation: `LCS complete! Length = ${dp[m]?.[n] ?? 0}, Longest Common Subsequence = "${lcs}".`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const lcsLengthDefinition: AlgorithmDefinition<LcsInput, MatrixGridPayload> = {
  id: 'P13',
  slug: 'lcs-length',
  name: 'Longest Common Subsequence (LCS)',
  category: 'dynamic-programming',
  subcategory: 'Dynamic Programming',
  source: 'repo',
  repoPath: 'Problems/LCS-Length.js',
  stageType: 'matrix-grid',
  summary:
    'Populates a 2D DP matrix over two strings and traces diagonal matches backward to build the LCS.',
  complexity: {
    timeBest: 'O(m · n)',
    timeAverage: 'O(m · n)',
    timeWorst: 'O(m · n)',
    space: 'O(m · n)',
  },
  code: LCS_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: LCS_PRESETS,
  parseCustomInput: parseLcsCustomInput,
  createRandomInput: (): LcsInput => {
    const chars = 'ABC';
    const mk = (len: number) =>
      Array.from(
        { length: len },
        () => chars[Math.floor(Math.random() * chars.length)] ?? 'A'
      ).join('');
    return { str1: mk(5), str2: mk(5) };
  },
  generateSteps: generateLcsSteps,
};
