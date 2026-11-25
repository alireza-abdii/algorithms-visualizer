import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface SuffixTextInput {
  text: string;
}

const SUFFIX_LCP_CODE = [
  'const buildSuffixArray = (s) => {',
  '  const suffixes = Array.from({ length: s.length }, (_, i) => ({',
  '    index: i,',
  '    suffix: s.slice(i),',
  '  }));',
  '  suffixes.sort((a, b) => a.suffix.localeCompare(b.suffix));',
  '  return suffixes.map((entry) => entry.index);',
  '};',
  '',
  'const buildLCPArray = (s, sa) => {',
  '  const n = s.length, rank = Array(n).fill(0), lcp = Array(n).fill(0);',
  '  for (let i = 0; i < n; i++) rank[sa[i]] = i;',
  '  let k = 0;',
  '  for (let i = 0; i < n; i++) {',
  '    if (rank[i] === n - 1) { k = 0; continue; }',
  '    const j = sa[rank[i] + 1];',
  '    while (i + k < n && j + k < n && s[i + k] === s[j + k]) k++;',
  '    lcp[rank[i]] = k;',
  '    if (k > 0) k--;',
  '  }',
  '  return lcp;',
  '};',
].join('\n');

const DEFAULT_INPUT: SuffixTextInput = {
  text: 'banana',
};

export function parseSuffixTextCustomInput(raw: string): SuffixTextInput | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (cleaned.length < 2 || cleaned.length > 14) {
    return null;
  }
  return { text: cleaned };
}

export function generateSuffixAndLcpSteps(
  input: SuffixTextInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const s = input.text;
  const n = s.length;
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'matrix-grid', tables: [] },
        highlights: {},
        activeLines: [1],
        explanation: 'Empty input string has no suffixes.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const unsortedSuffixes = Array.from({ length: n }, (_, index) => ({
    index,
    suffix: s.slice(index),
  }));
  const sortedSuffixes = [...unsortedSuffixes].sort((a, b) => a.suffix.localeCompare(b.suffix));
  const sa = sortedSuffixes.map((entry) => entry.index);
  const rank = Array<number>(n).fill(-1);
  const lcp = Array<number | string>(n).fill('·');

  const buildPayload = (
    rows: readonly { index: number; suffix: string }[],
    rowStates: Record<number, SemanticVizState>,
    lcpStates: Record<number, SemanticVizState>,
    rankStates: Record<number, SemanticVizState>,
    summary: Record<string, string | number>
  ): MatrixGridPayload => {
    const suffixCells: (string | number)[][] = rows.map((row, rIdx) => [
      row.index,
      lcp[rIdx] ?? '·',
      row.suffix,
    ]);
    const suffixCellStates: Record<string, SemanticVizState> = {};
    for (let r = 0; r < rows.length; r++) {
      const rowState = rowStates[r];
      if (rowState) {
        suffixCellStates[`${r},0`] = rowState;
        suffixCellStates[`${r},2`] = rowState;
      }
      const lcpState = lcpStates[r];
      if (lcpState) {
        suffixCellStates[`${r},1`] = lcpState;
      }
    }

    const suffixTable: MatrixTableItem = {
      id: 'suffix-table',
      label: 'Suffix Array (SA) & Kasai LCP Table',
      colHeaders: ['SA[r]', 'LCP[r]', 'Suffix'],
      rowHeaders: rows.map((_, idx) => `r=${idx}`),
      cells: suffixCells,
      cellStates: suffixCellStates,
    };

    const rankCellStates: Record<string, SemanticVizState> = {};
    for (let c = 0; c < n; c++) {
      const st = rankStates[c];
      if (st) {
        rankCellStates[`1,${c}`] = st;
        rankCellStates[`0,${c}`] = st;
      }
    }

    const rankTable: MatrixTableItem = {
      id: 'rank-table',
      label: 'Original Indices & Inverse rank[i] Lookup',
      colHeaders: Array.from({ length: n }, (_, idx) => `[${idx}]`),
      rowHeaders: ['Char', 'Rank'],
      cells: [
        Array.from(s),
        rank.map((val) => (val === -1 ? '·' : val)),
      ],
      cellStates: rankCellStates,
    };

    return {
      kind: 'matrix-grid',
      tables: [suffixTable, rankTable],
      summary,
    };
  };

  // Step 1: Extract unsorted suffixes
  steps.push({
    id: stepId++,
    payload: buildPayload(unsortedSuffixes, {}, {}, {}, { string: s, phase: 'extract-suffixes' }),
    highlights: {},
    activeLines: [1, 2, 3, 4],
    explanation: `Generate all ${n} suffixes s[0..n-1] for "${s}" before lexicographical sorting.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  // Step 2: Sort suffixes lexicographically
  comparisons += Math.max(1, Math.round(n * Math.log2(Math.max(2, n))));
  steps.push({
    id: stepId++,
    payload: buildPayload(
      sortedSuffixes,
      Object.fromEntries(sortedSuffixes.map((_, r) => [r, 'active' as const])),
      {},
      {},
      { string: s, sa: `[${sa.join(', ')}]`, phase: 'sorted-sa' }
    ),
    highlights: {},
    activeLines: [6, 7],
    explanation: `Lexicographically sort suffixes to produce Suffix Array SA = [${sa.join(', ')}].`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'swap', valueNorm: 0.45 },
  });

  // Step 3: Populate inverse rank[] array
  for (let r = 0; r < n; r++) {
    const suffixStart = sa[r];
    if (suffixStart !== undefined) {
      rank[suffixStart] = r;
      arrayAccesses++;
    }
  }
  steps.push({
    id: stepId++,
    payload: buildPayload(
      sortedSuffixes,
      {},
      {},
      Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 'sorted' as const])),
      { rank: `[${rank.join(', ')}]`, phase: 'inverse-rank' }
    ),
    highlights: {},
    activeLines: [11, 12],
    explanation: `Build inverse lookup rank[SA[r]] = r so any suffix start index i maps in O(1) to its sorted row rank[i].`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
  });

  // Step 4: Kasai's O(n) LCP construction
  let k = 0;
  for (let i = 0; i < n; i++) {
    const r = rank[i] ?? 0;
    arrayAccesses++;

    if (r === n - 1) {
      lcp[r] = 0;
      k = 0;
      steps.push({
        id: stepId++,
        payload: buildPayload(
          sortedSuffixes,
          { [r]: 'eliminated' },
          { [r]: 'sorted' },
          { [i]: 'pivot' },
          { i, rank: r, k: 0, phase: 'last-row' }
        ),
        highlights: {},
        activeLines: [14, 15],
        explanation: `Suffix s[${i}..] ("${s.slice(i)}") sits at last sorted row r=${r}; no next suffix exists → LCP[${r}] = 0, reset k = 0.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
      continue;
    }

    const j = sa[r + 1] ?? 0;
    arrayAccesses++;

    while (i + k < n && j + k < n && s[i + k] === s[j + k]) {
      comparisons++;
      k++;
    }
    if (i + k < n && j + k < n) {
      comparisons++;
    }

    lcp[r] = k;
    const sharedPrefix = k > 0 ? `"${s.slice(i, i + k)}"` : '∅';

    steps.push({
      id: stepId++,
      payload: buildPayload(
        sortedSuffixes,
        { [r]: 'active', [r + 1]: 'compare' },
        { [r]: k > 0 ? 'found' : 'sorted' },
        { [i]: 'active', [j]: 'compare' },
        { i, nextSA: j, rank: r, lcp: k, prefix: sharedPrefix }
      ),
      highlights: {},
      activeLines: [16, 17, 18],
      explanation: `Kasai i=${i} (row r=${r}: "${s.slice(i)}") vs next row r+1=${r + 1} (s[${j}..]: "${s.slice(j)}"): shared prefix ${sharedPrefix} → LCP[${r}] = ${k}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: k > 0 ? 'found' : 'compare', valueNorm: (i + 1) / n },
    });

    if (k > 0) {
      k--;
      steps.push({
        id: stepId++,
        payload: buildPayload(
          sortedSuffixes,
          { [r]: 'sorted' },
          { [r]: 'sorted' },
          { [i]: 'sorted' },
          { nextStartK: k, phase: 'reuse-k' }
        ),
        highlights: {},
        activeLines: [19],
        explanation: `Drop first char for next iteration i+1=${i + 1}: Kasai invariant guarantees at least k - 1 = ${k} matched chars carry over in O(1)!`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    }
  }

  steps.push({
    id: stepId++,
    payload: buildPayload(
      sortedSuffixes,
      Object.fromEntries(sortedSuffixes.map((_, r) => [r, 'sorted' as const])),
      Object.fromEntries(sortedSuffixes.map((_, r) => [r, 'found' as const])),
      Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 'sorted' as const])),
      { sa: `[${sa.join(', ')}]`, lcp: `[${lcp.join(', ')}]` }
    ),
    highlights: {},
    activeLines: [21],
    explanation: `Complete! SA = [${sa.join(', ')}] and LCP = [${lcp.join(', ')}] for "${s}".`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const suffixAndLcpDefinition: AlgorithmDefinition<SuffixTextInput, MatrixGridPayload> = {
  id: 'T04',
  slug: 'suffix-array-lcp',
  name: 'Suffix Array & Kasai LCP',
  category: 'searching',
  subcategory: 'String & Pattern Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Suffix-Array-and-LCP-Array.js',
  stageType: 'matrix-grid',
  summary:
    'Sorts all string suffixes lexicographically and runs Kasai’s linear pass to measure shared LCP lengths.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log² n)',
    timeWorst: 'O(n² log n)',
    space: 'O(n)',
  },
  code: SUFFIX_LCP_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample ("banana")',
      description: 'Default string from Search-Algorithms/Suffix-Array-and-LCP-Array.js (LCP = [1,3,0,0,2,0]).',
      data: DEFAULT_INPUT,
    },
    {
      id: 'mississippi',
      label: 'Classic ("mississippi")',
      description: 'Demonstrates high LCP values ("issi" length 4) across repeated substrings.',
      data: { text: 'mississippi' },
    },
    {
      id: 'ababba',
      label: 'Alternating ("ababba")',
      description: 'Highlights Kasai k-- reuse across interleaved "ab"/"ba" suffixes.',
      data: { text: 'ababba' },
    },
    {
      id: 'distinct',
      label: 'All Unique ("abcdef")',
      description: 'No adjacent suffixes share prefixes, producing LCP = [0,0,0,0,0,0].',
      data: { text: 'abcdef' },
    },
  ],
  parseCustomInput: parseSuffixTextCustomInput,
  createRandomInput: (): SuffixTextInput => {
    const alphabet = 'abc';
    const text = Array.from(
      { length: 7 },
      () => alphabet[Math.floor(Math.random() * alphabet.length)] ?? 'a'
    ).join('');
    return { text };
  },
  generateSteps: generateSuffixAndLcpSteps,
};
