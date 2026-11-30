import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface RodCuttingInput {
  prices: readonly number[];
  length: number;
}

const ROD_CUTTING_DP_CODE = [
  'const rodCuttingDP = (prices, n) => {',
  '  const dp = Array(n + 1).fill(0), cuts = Array(n + 1).fill(0);',
  '',
  '  for (let i = 1; i <= n; i++) {',
  '    let max = -Infinity;',
  '    for (let j = 1; j <= i; j++) {',
  '      if (prices[j - 1] + dp[i - j] > max) {',
  '        max = prices[j - 1] + dp[i - j];',
  '        cuts[i] = j;',
  '      }',
  '    }',
  '    dp[i] = max;',
  '  }',
  '',
  '  const resultCuts = [];',
  '  for (let len = n; len > 0; len -= cuts[len]) resultCuts.push(cuts[len]);',
  '  return { maxProfit: dp[n], cuts: resultCuts };',
  '};',
].join('\n');

const DEFAULT_INPUT: RodCuttingInput = {
  prices: [2, 5, 7, 8],
  length: 4,
};

export function parseRodCuttingCustomInput(raw: string): RodCuttingInput | null {
  const [pricesPart, lenPart] = raw.split('|');
  const prices = (pricesPart ?? '')
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map(Number);

  if (prices.length < 2 || prices.length > 12 || prices.some((p) => !Number.isFinite(p) || p < 0)) {
    return null;
  }

  let length = prices.length;
  if (lenPart !== undefined && lenPart.trim().length > 0) {
    const parsedLen = Number(lenPart.trim());
    if (!Number.isInteger(parsedLen) || parsedLen < 1 || parsedLen > prices.length) {
      return null;
    }
    length = parsedLen;
  }

  return { prices, length };
}

export function generateRodCuttingDpSteps(
  input: RodCuttingInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const n = Math.max(1, Math.min(input.length, input.prices.length));
  const prices = input.prices.slice(0, n);
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  const dp: (number | string)[] = Array<number | string>(n + 1).fill(0);
  const cuts: (number | string)[] = Array<number | string>(n + 1).fill(0);

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...dp],
      target: `Max Revenue (n=${n})`,
      secondaryCells: cuts.map((c, idx) => (idx === 0 ? '—' : c)),
      secondaryLabel: 'First-Cut Table cuts[0..n]',
      annotations: { prices: `[${prices.join(', ')}]`, phase: 'init' },
    },
    highlights: { 0: 'sorted' },
    activeLines: [1, 2],
    explanation: `Initialize dp[0..${n}] = 0 and cuts[0..${n}] = 0 for price table [${prices.join(', ')}].`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 1; i <= n; i++) {
    let best = -Infinity;
    let bestCut = 0;

    for (let j = 1; j <= i; j++) {
      const firstPiecePrice = prices[j - 1] ?? 0;
      const remainderRevenue = Number(dp[i - j]);
      const candidate = firstPiecePrice + remainderRevenue;
      comparisons++;
      arrayAccesses += 2;
      const improved = candidate > best;

      if (improved) {
        best = candidate;
        bestCut = j;
        cuts[i] = j;
        dp[i] = best;
      }

      const highlights: Record<number, SemanticVizState> = {};
      for (let s = 0; s < i; s++) highlights[s] = 'sorted';
      highlights[i - j] = 'active';
      highlights[i] = improved ? 'found' : 'compare';

      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...dp],
          target: `Max Revenue (n=${n})`,
          windowRange: [i - j, i],
          secondaryCells: cuts.map((c, idx) => (idx === 0 ? '—' : `cut=${c}`)),
          secondaryLabel: 'First-Cut Table cuts[0..n]',
          annotations: {
            i,
            tryCutJ: j,
            formula: `p[${j - 1}](${firstPiecePrice}) + dp[${i - j}](${remainderRevenue}) = ${candidate}`,
            bestSoFar: best,
          },
        },
        highlights,
        pointers: [
          { id: 'rem', label: `dp[${i - j}]`, index: i - j, tone: 'active' },
          { id: 'cur', label: `i=${i}`, index: i, tone: improved ? 'found' : 'compare' },
        ],
        activeLines: improved ? [6, 7, 8, 9] : [6, 7],
        explanation: improved
          ? `Length i=${i}, cut j=${j}: p[${j - 1}](${firstPiecePrice}) + dp[${i - j}](${remainderRevenue}) = ${candidate} — new best! Set cuts[${i}] = ${j}.`
          : `Length i=${i}, cut j=${j}: candidate ${candidate} <= current best ${best}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: improved ? 'found' : 'compare', valueNorm: i / n },
      });
    }

    dp[i] = best;
    const settledHighlights: Record<number, SemanticVizState> = {};
    for (let s = 0; s <= i; s++) settledHighlights[s] = 'sorted';
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...dp],
        target: `Max Revenue (n=${n})`,
        secondaryCells: cuts.map((c, idx) => (idx === 0 ? '—' : `cut=${c}`)),
        secondaryLabel: 'First-Cut Table cuts[0..n]',
        annotations: { settled: `dp[${i}] = ${best}`, firstCut: bestCut },
      },
      highlights: settledHighlights,
      pointers: [{ id: 'done', label: `opt=${best}`, index: i, tone: 'sorted' }],
      activeLines: [12],
      explanation: `Subproblem length ${i} settled: dp[${i}] = ${best} with first cut = ${bestCut}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    });
  }

  // Reconstruct optimal physical rod pieces
  const resultCuts: number[] = [];
  let rem = n;
  while (rem > 0) {
    const c = Number(cuts[rem]);
    resultCuts.push(c);
    rem -= c;
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let s = 0; s < n; s++) finalHighlights[s] = 'sorted';
  finalHighlights[n] = 'found';

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...dp],
      target: `Max Revenue (n=${n})`,
      secondaryCells: resultCuts.map((c) => `len ${c} ($${prices[c - 1] ?? 0})`),
      secondaryLabel: 'Reconstructed Optimal Rod Slices',
      annotations: {
        maxProfit: Number(dp[n]),
        optimalCuts: `[${resultCuts.join(' + ')}] = ${n}`,
      },
    },
    highlights: finalHighlights,
    pointers: [{ id: 'ans', label: `max=${dp[n]}`, index: n, tone: 'found' }],
    activeLines: [15, 16, 17],
    explanation: `Reconstruct cuts via cuts[] table: optimal slices [${resultCuts.join(' + ')}] achieve maximum profit = ${dp[n]}!`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const rodCuttingDpDefinition: AlgorithmDefinition<RodCuttingInput, MemoryCellPayload> = {
  id: 'P10',
  slug: 'rod-cutting-dp',
  name: 'Rod Cutting (Bottom-Up DP)',
  category: 'dynamic-programming',
  subcategory: 'Dynamic Programming',
  source: 'repo',
  repoPath: 'Problems/Rod-Cutting-DP.js',
  stageType: 'memory-cells',
  summary:
    'Tabulates optimal revenue dp[i] and first-cut length cuts[i] to reconstruct optimal rod slices.',
  complexity: {
    timeBest: 'O(n²)',
    timeAverage: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(n)',
  },
  code: ROD_CUTTING_DP_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample (n=4, [2,5,7,8])',
      description:
        'Default prices from Problems/Rod-Cutting-DP.js; best profit is 10 via cuts [2 + 2].',
      data: DEFAULT_INPUT,
    },
    {
      id: 'clrs-length-8',
      label: 'CLRS Classic (n=8)',
      description:
        'Famous textbook price list [1,5,8,9,10,17,17,20] yielding max profit 22 via [2 + 6].',
      data: { prices: [1, 5, 8, 9, 10, 17, 17, 20], length: 8 },
    },
    {
      id: 'whole-rod',
      label: 'Whole Uncut Optimal (n=5)',
      description: 'Bulk premium price on full length 5 beats any split (max profit 15).',
      data: { prices: [1, 3, 5, 7, 15], length: 5 },
    },
    {
      id: 'unit-slices',
      label: 'Unit-Length Dominated (n=4)',
      description: 'High piece-1 value forces four unit slices [1 + 1 + 1 + 1] = 16.',
      data: { prices: [4, 5, 6, 7], length: 4 },
    },
  ],
  parseCustomInput: parseRodCuttingCustomInput,
  createRandomInput: (): RodCuttingInput => {
    const length = 5;
    let prev = 1;
    const prices = Array.from({ length }, () => {
      prev += Math.floor(Math.random() * 4) + 1;
      return prev;
    });
    return { prices, length };
  },
  generateSteps: generateRodCuttingDpSteps,
};
