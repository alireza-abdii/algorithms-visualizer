import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface KnapsackInput {
  weights: readonly number[];
  values: readonly number[];
  capacity: number;
}

const KNAPSACK_CODE = [
  'const knapsack = (weights, values, capacity) => {',
  '  const n = weights.length;',
  '  const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));',
  '',
  '  for (let i = 1; i <= n; i++) {',
  '    for (let w = 1; w <= capacity; w++) {',
  '      if (weights[i - 1] <= w) {',
  '        dp[i][w] = Math.max(values[i - 1] + dp[i - 1][w - weights[i - 1]], dp[i - 1][w]);',
  '      } else {',
  '        dp[i][w] = dp[i - 1][w];',
  '      }',
  '    }',
  '  }',
  '  let w = capacity; const selectedItems = [];',
  '  for (let i = n; i > 0 && w > 0; i--) {',
  '    if (dp[i][w] !== dp[i - 1][w]) { selectedItems.push(i - 1); w -= weights[i - 1]; }',
  '  }',
  '  return { maxValue: dp[n][capacity], selectedItems };',
  '};',
].join('\n');

const DEFAULT_INPUT: KnapsackInput = {
  weights: [2, 3, 4, 5],
  values: [3, 4, 5, 6],
  capacity: 5,
};

export function parseKnapsackCustomInput(raw: string): KnapsackInput | null {
  const [wPart, vPart, capPart] = raw.split('|').map((s) => s.trim());
  const weights = (wPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);
  const values = (vPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);
  const capacity = Number(capPart);

  if (
    weights.length < 1 ||
    weights.length > 6 ||
    weights.length !== values.length ||
    weights.some((w) => !Number.isInteger(w) || w < 1 || w > 12) ||
    values.some((v) => !Number.isFinite(v) || v < 0) ||
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    capacity > 10
  ) {
    return null;
  }

  return { weights, values, capacity };
}

export function generateKnapsackSteps(
  input: KnapsackInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const n = Math.min(input.weights.length, input.values.length, 6);
  const weights = input.weights.slice(0, n);
  const values = input.values.slice(0, n);
  const capacity = Math.max(1, Math.min(10, Math.round(input.capacity)));
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(capacity + 1).fill(0));
  const arrows: Record<string, 'diag' | 'up' | 'left'> = {};
  const selectedSet = new Set<number>();

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const buildPayload = (
    activeItemIdx: number | undefined,
    dpCellStates: Record<string, SemanticVizState>,
    summary: Record<string, string | number>
  ): MatrixGridPayload => {
    const itemStates: Record<string, SemanticVizState> = {};
    for (let idx = 0; idx < n; idx++) {
      const state: SemanticVizState | undefined = selectedSet.has(idx)
        ? 'found'
        : activeItemIdx === idx
          ? 'active'
          : undefined;
      if (state) {
        itemStates[`0,${idx}`] = state;
        itemStates[`1,${idx}`] = state;
        itemStates[`2,${idx}`] = state;
      }
    }

    const itemsTable: MatrixTableItem = {
      id: 'knapsack-items',
      label: 'Available Items (i = 0..n-1)',
      colHeaders: Array.from({ length: n }, (_, idx) => `Item ${idx}`),
      rowHeaders: ['Weight', 'Value', 'Picked'],
      cells: [
        [...weights],
        [...values],
        Array.from({ length: n }, (_, idx) => (selectedSet.has(idx) ? 'YES' : '—')),
      ],
      cellStates: itemStates,
    };

    const dpTable: MatrixTableItem = {
      id: 'knapsack-dp',
      label: `0/1 Knapsack DP Matrix dp[i][w] (${n + 1}×${capacity + 1})`,
      rowHeaders: ['∅', ...Array.from({ length: n }, (_, idx) => `Item ${idx}`)],
      colHeaders: Array.from({ length: capacity + 1 }, (_, w) => `w=${w}`),
      cells: dp.map((row) => [...row]),
      cellStates: dpCellStates,
      arrows: { ...arrows },
    };

    return {
      kind: 'matrix-grid',
      tables: [itemsTable, dpTable],
      summary,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload(
      undefined,
      Object.fromEntries(
        Array.from({ length: capacity + 1 }, (_, w) => [`0,${w}`, 'sorted' as const])
      ),
      { items: n, capacity, phase: 'init' }
    ),
    highlights: {},
    activeLines: [1, 2, 3],
    explanation: `Allocate (${n + 1})×(${capacity + 1}) DP table filled with base-case zeros for capacity W = ${capacity}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 1; i <= n; i++) {
    const wt = weights[i - 1] ?? 0;
    const val = values[i - 1] ?? 0;

    for (let w = 1; w <= capacity; w++) {
      comparisons++;
      arrayAccesses += 2;

      if (wt <= w) {
        const excludeVal = dp[i - 1]?.[w] ?? 0;
        const remW = w - wt;
        const includeBase = dp[i - 1]?.[remW] ?? 0;
        const includeVal = val + includeBase;
        const choseInclude = includeVal > excludeVal;
        dp[i]![w] = Math.max(includeVal, excludeVal);
        arrows[`${i},${w}`] = choseInclude ? 'diag' : 'up';

        steps.push({
          id: stepId++,
          payload: buildPayload(
            i - 1,
            {
              [`${i - 1},${w}`]: choseInclude ? 'compare' : 'found',
              [`${i - 1},${remW}`]: choseInclude ? 'pivot' : 'compare',
              [`${i},${w}`]: choseInclude ? 'found' : 'active',
            },
            {
              item: `Item ${i - 1} (w=${wt}, v=${val})`,
              w,
              decision: choseInclude
                ? `Take (${val}+dp[${i - 1}][${remW}]=${includeVal} > ${excludeVal})`
                : `Skip (${excludeVal} >= ${includeVal})`,
            }
          ),
          highlights: {},
          activeLines: [7, 8],
          explanation: choseInclude
            ? `Item ${i - 1} fits at w=${w}: take (${val} + ${includeBase} = ${includeVal}) beats skip (${excludeVal}) → dp[${i}][${w}] = ${dp[i]![w]}.`
            : `Item ${i - 1} fits at w=${w}, but skip (${excludeVal}) >= take (${includeVal}) → dp[${i}][${w}] = ${dp[i]![w]}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: choseInclude ? 'found' : 'compare', valueNorm: i / n },
        });
      } else {
        dp[i]![w] = dp[i - 1]?.[w] ?? 0;
        arrows[`${i},${w}`] = 'up';

        steps.push({
          id: stepId++,
          payload: buildPayload(
            i - 1,
            {
              [`${i - 1},${w}`]: 'pivot',
              [`${i},${w}`]: 'eliminated',
            },
            {
              item: `Item ${i - 1} (w=${wt} > w=${w})`,
              decision: `Too heavy — copy dp[${i - 1}][${w}] = ${dp[i]![w]}`,
            }
          ),
          highlights: {},
          activeLines: [9, 10],
          explanation: `Item ${i - 1} weight (${wt}) > capacity (${w}) — inherit dp[${i - 1}][${w}] = ${dp[i]![w]}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      }
    }
  }

  // Traceback phase
  let remW = capacity;
  const tracebackCells: Record<string, SemanticVizState> = {};

  for (let i = n; i > 0 && remW > 0; i--) {
    const cur = dp[i]?.[remW] ?? 0;
    const above = dp[i - 1]?.[remW] ?? 0;
    comparisons++;
    arrayAccesses += 2;

    if (cur !== above) {
      selectedSet.add(i - 1);
      tracebackCells[`${i},${remW}`] = 'found';
      const wt = weights[i - 1] ?? 0;
      const val = values[i - 1] ?? 0;

      steps.push({
        id: stepId++,
        payload: buildPayload(
          i - 1,
          { ...tracebackCells },
          {
            traceback: `dp[${i}][${remW}](${cur}) !== dp[${i - 1}][${remW}](${above})`,
            picked: `Item ${i - 1} (w=${wt}, v=${val})`,
          }
        ),
        highlights: {},
        activeLines: [15, 16],
        explanation: `Traceback (${i},${remW}): ${cur} !== ${above} → Item ${i - 1} WAS selected! Reduce remaining capacity ${remW} → ${remW - wt}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: 0.85 },
      });

      remW -= wt;
    } else {
      tracebackCells[`${i},${remW}`] = 'pivot';
      steps.push({
        id: stepId++,
        payload: buildPayload(
          i - 1,
          { ...tracebackCells },
          {
            traceback: `dp[${i}][${remW}] === dp[${i - 1}][${remW}] (${cur})`,
            skipped: `Item ${i - 1}`,
          }
        ),
        highlights: {},
        activeLines: [15, 16],
        explanation: `Traceback (${i},${remW}): value equals row above (${cur}) — Item ${i - 1} was NOT selected.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    }
  }

  const pickedList = [...selectedSet].sort((a, b) => a - b);
  steps.push({
    id: stepId++,
    payload: buildPayload(
      undefined,
      { ...tracebackCells },
      {
        maxValue: dp[n]?.[capacity] ?? 0,
        selectedItems: `[${pickedList.join(', ')}]`,
      }
    ),
    highlights: {},
    activeLines: [18],
    explanation: `0/1 Knapsack complete! Max Value = ${dp[n]?.[capacity]} using item indices [${pickedList.join(', ')}].`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const knapsackDefinition: AlgorithmDefinition<KnapsackInput, MatrixGridPayload> = {
  id: 'P12',
  slug: 'knapsack-01',
  name: '0/1 Knapsack',
  category: 'dynamic-programming',
  subcategory: 'Dynamic Programming',
  source: 'repo',
  repoPath: 'Problems/Knapsack.js',
  stageType: 'matrix-grid',
  summary:
    'Solves weight-constrained value maximization via an (n+1)×(W+1) DP grid and item traceback.',
  complexity: {
    timeBest: 'O(n · W)',
    timeAverage: 'O(n · W)',
    timeWorst: 'O(n · W)',
    space: 'O(n · W)',
  },
  code: KNAPSACK_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample (W=5 → Value 7)',
      description: 'Exact dataset from Problems/Knapsack.js selecting items 0 & 1 for value 7.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'classic-combo',
      label: 'Optimal Subset (W=7 → Value 9)',
      description: 'Selects items [1, 2] (weights 3+4=7, values 4+5=9) over heaviest item.',
      data: { weights: [1, 3, 4, 5], values: [1, 4, 5, 7], capacity: 7 },
    },
    {
      id: 'greedy-trap',
      label: 'Greedy Ratio Trap (W=6 → Value 22)',
      description: 'Highest unit-ratio item (w=4, v=15) loses to taking both w=3 items (v=22).',
      data: { weights: [4, 3, 3], values: [15, 11, 11], capacity: 6 },
    },
    {
      id: 'single-heavy',
      label: 'Single Heavy Winner (W=4 → Value 8)',
      description: 'Full-capacity single item beats lighter partial pairs.',
      data: { weights: [2, 3, 4], values: [3, 5, 8], capacity: 4 },
    },
  ],
  parseCustomInput: parseKnapsackCustomInput,
  createRandomInput: (): KnapsackInput => {
    const n = 4;
    const weights = Array.from({ length: n }, () => Math.floor(Math.random() * 4) + 1);
    const values = weights.map((w) => w * 2 + Math.floor(Math.random() * 5));
    return { weights, values, capacity: 6 };
  },
  generateSteps: generateKnapsackSteps,
};
