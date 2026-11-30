import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface MatrixChainInput {
  dims: readonly number[];
}

const MATRIX_CHAIN_CODE = [
  'const matrixChainOrder = (dims) => {',
  '  const n = dims.length - 1;',
  '  const m = Array.from({ length: n }, () => Array(n).fill(0));',
  '  const s = Array.from({ length: n }, () => Array(n).fill(0));',
  '',
  '  for (let l = 2; l <= n; l++) {',
  '    for (let i = 0; i <= n - l; i++) {',
  '      const j = i + l - 1; m[i][j] = Infinity;',
  '      for (let k = i; k < j; k++) {',
  '        const cost = m[i][k] + m[k + 1][j] + dims[i] * dims[k + 1] * dims[j + 1];',
  '        if (cost < m[i][j]) { m[i][j] = cost; s[i][j] = k; }',
  '      }',
  '    }',
  '  }',
  '  return { minCost: m[0][n - 1], parentheses: buildParens(s, 0, n - 1) };',
  '};',
].join('\n');

const DEFAULT_INPUT: MatrixChainInput = {
  // Repo matrices: [3,5], [5,8], [8,2], [2,7], [7,3]
  dims: [3, 5, 8, 2, 7, 3],
};

const MATRIX_CHAIN_PRESETS: readonly InputPreset<MatrixChainInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo 5-Matrix Chain ([3,5,8,2,7,3])',
    description: 'Exact 5 matrices from Problems/Matrix-Chain-Order.js.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'three-matrix-contrast',
    label: '10× Cost Saving Contrast (3 Matrices)',
    description: 'Dims [10,100,5,50]: A1*(A2*A3) = 7,500 ops vs (A1*A2)*A3 = 75,000 ops!',
    data: { dims: [10, 100, 5, 50] },
  },
  {
    id: 'clrs-4',
    label: 'CLRS 4-Matrix Chain ([10,30,5,60])',
    description: 'Three compatible matrices yielding optimal cost 4,500.',
    data: { dims: [10, 30, 5, 60] },
  },
  {
    id: 'clrs-6',
    label: 'CLRS 6-Matrix Benchmark',
    description: 'Six matrices [30,35,15,5,10,20,25] yielding optimal cost 15,125.',
    data: { dims: [30, 35, 15, 5, 10, 20, 25] },
  },
];

export function parseMatrixChainCustomInput(raw: string): MatrixChainInput | null {
  const nums = raw
    .split(/[,\sx×;]+/)
    .filter(Boolean)
    .map(Number);

  if (
    nums.length < 3 ||
    nums.length > 7 ||
    nums.some((n) => !Number.isInteger(n) || n < 1 || n > 200)
  ) {
    return null;
  }

  return { dims: nums };
}

export function generateMatrixChainSteps(
  input: MatrixChainInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const dims = input.dims.slice(0, 7);
  const n = Math.max(1, dims.length - 1);
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  const m: (number | string)[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 0 : i > j ? '·' : '∞'))
  );
  const s: (number | string)[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i >= j ? '·' : '—'))
  );

  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const matrixHeaders = Array.from({ length: n }, (_, i) => `A${i + 1}(${dims[i]}×${dims[i + 1]})`);
  const shortHeaders = Array.from({ length: n }, (_, i) => `A${i + 1}`);

  const buildPayload = (
    mStates: Record<string, SemanticVizState>,
    sStates: Record<string, SemanticVizState>,
    summary: Record<string, string | number>
  ): MatrixGridPayload => {
    const costTable: MatrixTableItem = {
      id: 'm-cost',
      label: `Scalar Multiplications Cost Matrix m[i][j] (${n}×${n})`,
      rowHeaders: matrixHeaders,
      colHeaders: shortHeaders,
      cells: m.map((row) => [...row]),
      cellStates: mStates,
    };

    const splitTable: MatrixTableItem = {
      id: 's-split',
      label: `Optimal Split Index Matrix s[i][j]`,
      rowHeaders: shortHeaders,
      colHeaders: shortHeaders,
      cells: s.map((row) => [...row]),
      cellStates: sStates,
    };

    return {
      kind: 'matrix-grid',
      tables: [costTable, splitTable],
      summary,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload(
      Object.fromEntries(shortHeaders.map((_, d) => [`${d},${d}`, 'sorted' as const])),
      {},
      { matrices: n, dims: dims.join('×') }
    ),
    highlights: {},
    activeLines: [1, 2, 3, 4],
    explanation: `Initialize ${n}×${n} cost table m[i][i] = 0 for dimensions [${dims.join(', ')}].`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let len = 2; len <= n; len++) {
    for (let i = 0; i <= n - len; i++) {
      const j = i + len - 1;
      let bestCost = Infinity;
      let bestK = i;

      for (let k = i; k < j; k++) {
        const leftCost = Number(m[i]?.[k]);
        const rightCost = Number(m[k + 1]?.[j]);
        const multCost = (dims[i] ?? 1) * (dims[k + 1] ?? 1) * (dims[j + 1] ?? 1);
        const total = leftCost + rightCost + multCost;
        comparisons++;

        const improved = total < bestCost;
        if (improved) {
          bestCost = total;
          bestK = k;
          m[i]![j] = total;
          s[i]![j] = k + 1; // display 1-based split after A{k+1} cleanly while matching index logic
          swaps++;
        }

        const mStates: Record<string, SemanticVizState> = {
          [`${i},${k}`]: 'active',
          [`${k + 1},${j}`]: 'pivot',
          [`${i},${j}`]: improved ? 'found' : 'compare',
        };
        const sStates: Record<string, SemanticVizState> = {
          [`${i},${j}`]: improved ? 'found' : 'compare',
        };

        steps.push({
          id: stepId++,
          payload: buildPayload(mStates, sStates, {
            chainLen: len,
            span: `A${i + 1}..A${j + 1}`,
            splitK: `after A${k + 1}`,
            cost: `${leftCost} + ${rightCost} + (${dims[i]}·${dims[k + 1]}·${dims[j + 1]}) = ${total}`,
          }),
          highlights: mStates,
          activeLines: improved ? [9, 10, 11] : [9, 10],
          explanation: improved
            ? `Span A${i + 1}..A${j + 1} (len=${len}), split after A${k + 1}: ${leftCost} + ${rightCost} + ${multCost} = ${total} (new minimum!).`
            : `Span A${i + 1}..A${j + 1}, split after A${k + 1}: cost ${total} >= current best ${bestCost}.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: improved ? 'found' : 'compare', valueNorm: len / n },
        });
      }

      // store zero-based split cleanly in helper closure via sNum lookup:
      void bestK;
    }
  }

  function buildParentheses(i: number, j: number): string {
    if (i === j) return `A${i + 1}`;
    const oneBasedK = Number(s[i]?.[j]);
    const k = oneBasedK - 1;
    return `(${buildParentheses(i, k)} * ${buildParentheses(k + 1, j)})`;
  }

  const expr = buildParentheses(0, n - 1);
  const minCost = Number(m[0]?.[n - 1]);

  steps.push({
    id: stepId++,
    payload: buildPayload(
      { [`0,${n - 1}`]: 'found' },
      { [`0,${n - 1}`]: 'found' },
      { minCost, parenthesization: expr }
    ),
    highlights: { [`0,${n - 1}`]: 'found' },
    activeLines: [15],
    explanation: `Matrix Chain Optimization complete! Minimum multiplications = ${minCost}, optimal parenthesization: ${expr}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const matrixChainOrderDefinition: AlgorithmDefinition<MatrixChainInput, MatrixGridPayload> =
  {
    id: 'P15',
    slug: 'matrix-chain-order',
    name: 'Matrix Chain Multiplication',
    category: 'dynamic-programming',
    subcategory: 'Dynamic Programming',
    source: 'repo',
    repoPath: 'Problems/Matrix-Chain-Order.js',
    stageType: 'matrix-grid',
    summary:
      'Fills upper-triangular cost m[i][j] and split s[i][j] tables to find minimum scalar parenthesization.',
    complexity: {
      timeBest: 'O(n³)',
      timeAverage: 'O(n³)',
      timeWorst: 'O(n³)',
      space: 'O(n²)',
    },
    code: MATRIX_CHAIN_CODE,
    defaultInput: DEFAULT_INPUT,
    presets: MATRIX_CHAIN_PRESETS,
    parseCustomInput: parseMatrixChainCustomInput,
    createRandomInput: (): MatrixChainInput => ({
      dims: Array.from({ length: 5 }, () => Math.floor(Math.random() * 14) + 2),
    }),
    generateSteps: generateMatrixChainSteps,
  };
