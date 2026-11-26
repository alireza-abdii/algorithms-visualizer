import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface OptimalBstInput {
  keys: readonly (number | string)[];
  p: readonly number[];
  q: readonly number[];
}

const OPTIMAL_BST_CODE = [
  'const optimalBST = (keys, p, q) => {',
  '  const n = keys.length;',
  '  const cost = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));',
  '  const weight = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));',
  '  for (let i = 0; i <= n; i++) { weight[i][i] = q[i]; cost[i][i] = q[i]; }',
  '',
  '  for (let len = 1; len <= n; len++) {',
  '    for (let i = 0; i <= n - len; i++) {',
  '      const j = i + len;',
  '      weight[i][j] = weight[i][j - 1] + p[j - 1] + q[j];',
  '      let minCost = Infinity;',
  '      for (let r = i + 1; r <= j; r++) {',
  '        const c = cost[i][r - 1] + cost[r][j] + weight[i][j];',
  '        if (c < minCost) { minCost = c; root[i][j] = r; }',
  '      }',
  '      cost[i][j] = minCost;',
  '    }',
  '  }',
  '  return cost[0][n];',
  '};',
].join('\n');

const DEFAULT_INPUT: OptimalBstInput = {
  keys: [1, 2, 3],
  p: [0.25, 0.2, 0.15],
  q: [0.05, 0.1, 0.15, 0.1],
};

const OBST_PRESETS: readonly InputPreset<OptimalBstInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (3 Keys)',
    description: 'Exact probabilities from Problems/Optimal-BST.js.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'clrs-4',
    label: '4-Key Skewed Demand',
    description: 'High demand on Key 3 pulls root rightwards to minimize expected search cost.',
    data: {
      keys: [10, 20, 30, 40],
      p: [0.1, 0.15, 0.35, 0.1],
      q: [0.05, 0.05, 0.05, 0.1, 0.05],
    },
  },
  {
    id: 'uniform-3',
    label: 'Symmetric Probabilities (Balanced)',
    description: 'Balanced weights settle middle key 2 as optimal root.',
    data: {
      keys: [1, 2, 3],
      p: [0.2, 0.3, 0.2],
      q: [0.05, 0.1, 0.1, 0.05],
    },
  },
  {
    id: 'clrs-5',
    label: 'CLRS 5-Key Classic',
    description: 'Classic textbook 5-key instance comparing p[] hits and q[] misses.',
    data: {
      keys: ['K1', 'K2', 'K3', 'K4', 'K5'],
      p: [0.15, 0.1, 0.05, 0.1, 0.2],
      q: [0.05, 0.1, 0.05, 0.05, 0.05, 0.1],
    },
  },
];

export function parseOptimalBstCustomInput(raw: string): OptimalBstInput | null {
  const [keysRaw, pRaw, qRaw] = raw.split('|').map((s) => s.trim());
  const keys = (keysRaw ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .slice(0, 5);
  const p = (pRaw ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);
  const q = (qRaw ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (
    keys.length < 2 ||
    p.length !== keys.length ||
    q.length !== keys.length + 1 ||
    p.some((v) => !Number.isFinite(v) || v < 0) ||
    q.some((v) => !Number.isFinite(v) || v < 0)
  ) {
    return null;
  }

  return { keys, p, q };
}

function fmt(val: number | string): string | number {
  if (typeof val === 'string') return val;
  if (!Number.isFinite(val)) return '∞';
  return Number(val.toFixed(2));
}

export function generateOptimalBstSteps(
  input: OptimalBstInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const n = Math.min(5, input.keys.length, input.p.length, input.q.length - 1);
  const keys = input.keys.slice(0, n);
  const p = input.p.slice(0, n);
  const q = input.q.slice(0, n + 1);
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  const cost: (number | string)[][] = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (__, j) => (i > j ? '·' : i === j ? q[i] ?? 0 : '∞'))
  );
  const weight: (number | string)[][] = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (__, j) => (i > j ? '·' : i === j ? q[i] ?? 0 : '·'))
  );
  const rootChoice: (string | number)[][] = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (__, j) => (i >= j ? '·' : '—'))
  );

  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const headers = Array.from({ length: n + 1 }, (_, idx) => String(idx));

  const buildPayload = (
    cStates: Record<string, SemanticVizState>,
    rStates: Record<string, SemanticVizState>,
    summary: Record<string, string | number>
  ): MatrixGridPayload => {
    const costTable: MatrixTableItem = {
      id: 'obst-cost',
      label: `Expected Search Cost Matrix cost[i][j] (${n + 1}×${n + 1})`,
      rowHeaders: headers,
      colHeaders: headers,
      cells: cost.map((row) => row.map(fmt)),
      cellStates: cStates,
    };
    const rootTable: MatrixTableItem = {
      id: 'obst-weight-root',
      label: `Subtree Weight weight[i][j] & Root Key Selection`,
      rowHeaders: headers,
      colHeaders: headers,
      cells: weight.map((row, rIdx) =>
        row.map((wVal, cIdx) => {
          if (rIdx >= cIdx) return fmt(wVal);
          const rk = rootChoice[rIdx]?.[cIdx];
          return typeof wVal === 'number' ? `${fmt(wVal)} (r=${rk})` : '·';
        })
      ),
      cellStates: rStates,
    };

    return {
      kind: 'matrix-grid',
      tables: [costTable, rootTable],
      summary,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload(
      Object.fromEntries(headers.map((_, d) => [`${d},${d}`, 'sorted' as const])),
      Object.fromEntries(headers.map((_, d) => [`${d},${d}`, 'sorted' as const])),
      { keys: keys.join(', '), phase: 'dummy-q-init' }
    ),
    highlights: {},
    activeLines: [1, 2, 3, 4, 5],
    explanation: `Seed diagonal base cases weight[i][i] = cost[i][i] = q[i] across dummy intervals q = [${q.join(', ')}].`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let len = 1; len <= n; len++) {
    for (let i = 0; i <= n - len; i++) {
      const j = i + len;
      const wVal =
        Number(weight[i]?.[j - 1]) + (p[j - 1] ?? 0) + (q[j] ?? 0);
      weight[i]![j] = Number(wVal.toFixed(4));

      let minCost = Infinity;
      let bestRoot = i + 1;

      for (let r = i + 1; r <= j; r++) {
        const leftCost = Number(cost[i]?.[r - 1]);
        const rightCost = Number(cost[r]?.[j]);
        const candidate = leftCost + rightCost + wVal;
        comparisons++;

        const improved = candidate < minCost;
        if (improved) {
          minCost = candidate;
          bestRoot = r;
          cost[i]![j] = Number(minCost.toFixed(4));
          rootChoice[i]![j] = String(keys[r - 1] ?? r);
          swaps++;
        }

        const cStates: Record<string, SemanticVizState> = {
          [`${i},${r - 1}`]: 'active',
          [`${r},${j}`]: 'pivot',
          [`${i},${j}`]: improved ? 'found' : 'compare',
        };

        steps.push({
          id: stepId++,
          payload: buildPayload(
            cStates,
            { [`${i},${j}`]: improved ? 'found' : 'compare' },
            {
              span: `[${i}..${j}]`,
              tryRoot: `key=${String(keys[r - 1] ?? r)} (r=${r})`,
              weight: fmt(wVal),
              candidateCost: fmt(candidate),
            }
          ),
          highlights: cStates,
          activeLines: improved ? [12, 13, 14] : [12, 13],
          explanation: improved
            ? `Range [${i}..${j}], root key ${String(keys[r - 1])}: cost[${i}][${r - 1}] + cost[${r}][${j}] + weight(${fmt(wVal)}) = ${fmt(candidate)} (new minimum!).`
            : `Range [${i}..${j}], root key ${String(keys[r - 1])}: cost ${fmt(candidate)} >= best ${fmt(minCost)}.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: improved ? 'found' : 'compare', valueNorm: len / n },
        });
      }

      rootChoice[i]![j] = String(keys[bestRoot - 1] ?? bestRoot);
    }
  }

  function buildTreeParen(i: number, j: number): string {
    if (i === j) return `d${i}`;
    const rk = String(rootChoice[i]?.[j] ?? '');
    const keyIdx = keys.findIndex((k) => String(k) === rk);
    const r = keyIdx >= i && keyIdx < j ? keyIdx + 1 : i + 1;
    if (i === r - 1 && r === j) return `${rk}`;
    const left = i === r - 1 ? '' : buildTreeParen(i, r - 1);
    const right = r === j ? '' : buildTreeParen(r, j);
    if (!left && !right) return rk;
    return `(${left || '·'} ← ${rk} → ${right || '·'})`;
  }

  const optimalCost = fmt(cost[0]?.[n] ?? 0);
  const structureExpr = buildTreeParen(0, n);

  steps.push({
    id: stepId++,
    payload: buildPayload(
      { [`0,${n}`]: 'found' },
      { [`0,${n}`]: 'found' },
      {
        minExpectedCost: optimalCost,
        rootKey: String(rootChoice[0]?.[n] ?? ''),
        optimalTree: structureExpr,
      }
    ),
    highlights: { [`0,${n}`]: 'found' },
    activeLines: [19],
    explanation: `Optimal BST complete! Minimum expected search cost = ${optimalCost} with tree ${structureExpr}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const optimalBstDefinition: AlgorithmDefinition<OptimalBstInput, MatrixGridPayload> = {
  id: 'P16',
  slug: 'optimal-bst',
  name: 'Optimal Binary Search Tree',
  category: 'dynamic-programming',
  subcategory: 'Dynamic Programming',
  source: 'repo',
  repoPath: 'Problems/Optimal-BST.js',
  stageType: 'matrix-grid',
  summary:
    'Minimizes expected search cost across key hit probabilities p[] and dummy miss probabilities q[].',
  complexity: {
    timeBest: 'O(n³)',
    timeAverage: 'O(n³)',
    timeWorst: 'O(n³)',
    space: 'O(n²)',
  },
  code: OPTIMAL_BST_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: OBST_PRESETS,
  parseCustomInput: parseOptimalBstCustomInput,
  createRandomInput: (): OptimalBstInput => {
    const keys = [1, 2, 3];
    const raw = Array.from({ length: 7 }, () => Math.floor(Math.random() * 5) + 1);
    const total = raw.reduce((a, b) => a + b, 0);
    const norm = raw.map((v) => Number((v / total).toFixed(2)));
    return {
      keys,
      p: norm.slice(0, 3),
      q: norm.slice(3, 7),
    };
  },
  generateSteps: generateOptimalBstSteps,
};
