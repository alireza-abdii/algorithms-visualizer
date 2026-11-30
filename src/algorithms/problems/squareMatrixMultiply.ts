import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type SquareMultiplyMode = 'standard' | 'repo-literal';

export interface SquareMatrixMultiplyInput {
  a: readonly (readonly number[])[];
  b: readonly (readonly number[])[];
  mode: SquareMultiplyMode;
}

const SQUARE_MATRIX_CODE = [
  '// Mode A: Standard O(n^3) Matrix Multiplication',
  'const squareMatrixMultiply = (A, B) => {',
  '  const n = A.length;',
  '  const result = Array.from({ length: n }, () => Array(n).fill(0));',
  '  for (let i = 0; i < n; i++) {',
  '    for (let j = 0; j < n; j++) {',
  '      for (let k = 0; k < n; k++) result[i][j] += A[i][k] * B[k][j];',
  '    }',
  '  }',
  '  return result;',
  '};',
  '',
  '// Mode B: Repo Literal Loop (Element-wise / Hadamard O(n^2))',
  'const squareMatrixRepoLiteral = (A, B) => {',
  '  const n = A.length;',
  '  const result = Array.from({ length: n }, () => Array(n).fill(0));',
  '  for (let i = 0; i < n; i++)',
  '    for (let j = 0; j < n; j++) result[i][j] += A[i][j] * B[i][j];',
  '  return result;',
  '};',
].join('\n');

const REPO_A = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];

const REPO_B = [
  [9, 8, 7],
  [6, 5, 4],
  [3, 2, 1],
];

const DEFAULT_INPUT: SquareMatrixMultiplyInput = {
  a: REPO_A,
  b: REPO_B,
  mode: 'standard',
};

const PRESETS: readonly InputPreset<SquareMatrixMultiplyInput>[] = [
  {
    id: 'repo-standard-3x3',
    label: 'Standard O(n³) — Repo 3×3',
    description:
      'True matrix product C = A × B (27 scalar multiplications) on the repo 3×3 matrices.',
    data: { a: REPO_A, b: REPO_B, mode: 'standard' },
  },
  {
    id: 'repo-literal-3x3',
    label: 'Element-wise (Repo Literal) — 3×3',
    description:
      'Replays the exact 2-loop Hadamard product written in Square-Matrix-Multiply.js (9 muls).',
    data: { a: REPO_A, b: REPO_B, mode: 'repo-literal' },
  },
  {
    id: 'baseline-4x4',
    label: '4×4 O(n³) Comparison Baseline',
    description:
      'Same 4×4 dataset used in Recursive Block & Strassen to compare 64 vs 49 scalar muls.',
    data: {
      a: [
        [1, 2, 3, 4],
        [5, 6, 7, 8],
        [9, 10, 11, 12],
        [13, 14, 15, 16],
      ],
      b: [
        [16, 15, 14, 13],
        [12, 11, 10, 9],
        [8, 7, 6, 5],
        [4, 3, 2, 1],
      ],
      mode: 'standard',
    },
  },
];

function parseSquareBlock(rawBlock: string): number[][] | null {
  const rowStrings = rawBlock
    .split(/[;\n]+/)
    .map((r) => r.trim())
    .filter(Boolean);
  const n = rowStrings.length;
  if (n < 2 || n > 4) {
    return null;
  }

  const rows: number[][] = [];
  for (const rowStr of rowStrings) {
    const nums = rowStr
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number);
    if (nums.length !== n || nums.some((v) => !Number.isFinite(v))) {
      return null;
    }
    rows.push(nums);
  }
  return rows;
}

export function parseSquareMatrixInput(raw: string): SquareMatrixMultiplyInput | null {
  const parts = raw.split(/[|*]/).map((s) => s.trim());
  if (parts.length < 2) {
    return null;
  }
  const a = parseSquareBlock(parts[0] ?? '');
  const b = parseSquareBlock(parts[1] ?? '');
  if (!a || !b || a.length !== b.length) {
    return null;
  }
  const mode: SquareMultiplyMode =
    parts[2] && parts[2].toLowerCase().includes('repo') ? 'repo-literal' : 'standard';
  return { a, b, mode };
}

export function createRandomSquareMatrixInput(): SquareMatrixMultiplyInput {
  const n = Math.random() < 0.5 ? 3 : 4;
  const rand = () => Math.floor(Math.random() * 10) - 1;
  return {
    a: Array.from({ length: n }, () => Array.from({ length: n }, rand)),
    b: Array.from({ length: n }, () => Array.from({ length: n }, rand)),
    mode: 'standard',
  };
}

export function generateSquareMatrixMultiplySteps(
  input: SquareMatrixMultiplyInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const A = input.a.map((r) => [...r]);
  const B = input.b.map((r) => [...r]);
  const n = A.length;
  const C = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const completed = new Set<string>();
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const makeTables = (
    activeI: number | null,
    activeJ: number | null,
    activeK: number | null,
    cellDone = false
  ): MatrixTableItem[] => {
    const aStates: Record<string, SemanticVizState> = {};
    const bStates: Record<string, SemanticVizState> = {};
    const cStates: Record<string, SemanticVizState> = {};

    for (const key of completed) {
      cStates[key] = 'sorted';
    }

    if (activeI !== null && activeJ !== null) {
      if (input.mode === 'repo-literal') {
        aStates[`${activeI},${activeJ}`] = 'active';
        bStates[`${activeI},${activeJ}`] = 'pivot';
        cStates[`${activeI},${activeJ}`] = 'found';
      } else {
        for (let col = 0; col < n; col++) {
          aStates[`${activeI},${col}`] = col === activeK ? 'active' : 'compare';
        }
        for (let row = 0; row < n; row++) {
          bStates[`${row},${activeJ}`] = row === activeK ? 'pivot' : 'compare';
        }
        cStates[`${activeI},${activeJ}`] = cellDone ? 'found' : 'swap';
      }
    }

    const headers = Array.from({ length: n }, (_, idx) => String(idx));
    return [
      {
        id: 'A',
        label: `Matrix A (${n}×${n})`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: A.map((r) => [...r]),
        cellStates: aStates,
      },
      {
        id: 'B',
        label: `Matrix B (${n}×${n})`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: B.map((r) => [...r]),
        cellStates: bStates,
      },
      {
        id: 'C',
        label:
          input.mode === 'repo-literal'
            ? `Hadamard Result (${n}×${n})`
            : `Matrix Product C = A × B (${n}×${n})`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: C.map((r) => [...r]),
        cellStates: cStates,
      },
    ];
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: makeTables(null, null, null),
      summary: {
        Mode: input.mode === 'repo-literal' ? 'Element-wise (Repo Literal)' : 'Standard O(n³)',
        Size: `${n}×${n}`,
        ScalarMuls: 0,
      },
    },
    highlights: {},
    activeLines: input.mode === 'repo-literal' ? [14, 15, 16] : [2, 3, 4],
    explanation:
      input.mode === 'repo-literal'
        ? `Initialize ${n}×${n} matrix result for the repo's element-wise loop A[i][j] * B[i][j].`
        : `Initialize ${n}×${n} matrix C for standard O(n³) inner-product multiplication (${n ** 3} scalar muls).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (input.mode === 'repo-literal') {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const aVal = A[i]?.[j] ?? 0;
        const bVal = B[i]?.[j] ?? 0;
        const prod = aVal * bVal;
        const rowC = C[i];
        if (rowC) rowC[j] = prod;
        comparisons++;
        arrayAccesses += 3;
        completed.add(`${i},${j}`);

        steps.push({
          id: stepId++,
          payload: {
            kind: 'matrix-grid',
            tables: makeTables(i, j, null, true),
            summary: {
              Cell: `C[${i}][${j}]`,
              Operation: `${aVal} · ${bVal} = ${prod}`,
              ScalarMuls: comparisons,
            },
          },
          highlights: {},
          activeLines: [17, 18],
          explanation: `Repo Literal: C[${i}][${j}] = A[${i}][${j}] × B[${i}][${j}] = ${aVal} × ${bVal} = ${prod}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: (i * n + j + 1) / (n * n) },
        });
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        for (let k = 0; k < n; k++) {
          const aVal = A[i]?.[k] ?? 0;
          const bVal = B[k]?.[j] ?? 0;
          const prod = aVal * bVal;
          const rowC = C[i];
          if (rowC) {
            rowC[j] = (rowC[j] ?? 0) + prod;
          }
          comparisons++;
          arrayAccesses += 3;

          steps.push({
            id: stepId++,
            payload: {
              kind: 'matrix-grid',
              tables: makeTables(i, j, k, k === n - 1),
              summary: {
                Target: `C[${i}][${j}]`,
                Term: `${aVal}·${bVal} = ${prod}`,
                Accum: C[i]?.[j] ?? 0,
                ScalarMuls: `${comparisons} / ${n ** 3}`,
              },
            },
            highlights: {},
            activeLines: [7],
            explanation: `C[${i}][${j}] += A[${i}][${k}] (${aVal}) × B[${k}][${j}] (${bVal}) → partial sum = ${C[i]?.[j] ?? 0}.`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
            soundEvent: {
              type: k === n - 1 ? 'found' : 'compare',
              valueNorm: (i * n + j + 1) / (n * n),
            },
          });
        }
        completed.add(`${i},${j}`);
      }
    }
  }

  const finalTables = makeTables(null, null, null);
  const doneStates: Record<string, SemanticVizState> = {};
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      doneStates[`${i},${j}`] = 'found';
    }
  }
  if (finalTables[2]) {
    finalTables[2].cellStates = doneStates;
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: finalTables,
      summary: {
        Status: 'Complete',
        Mode: input.mode === 'repo-literal' ? 'Repo Element-wise' : 'Standard O(n³)',
        ScalarMuls: comparisons,
      },
    },
    highlights: {},
    activeLines: input.mode === 'repo-literal' ? [19] : [10],
    explanation: `Complete! Finished ${n}×${n} ${input.mode === 'repo-literal' ? 'element-wise' : 'standard'} multiplication in ${comparisons} scalar multiplications.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const squareMatrixMultiplyDefinition: AlgorithmDefinition<
  SquareMatrixMultiplyInput,
  MatrixGridPayload
> = {
  id: 'P23',
  slug: 'square-matrix-multiply',
  name: 'Square Matrix Multiply',
  category: 'divide-and-conquer',
  subcategory: 'Divide & Conquer & Matrix Algebra',
  paradigm: 'Comparison / Scan',
  source: 'repo',
  repoPath: 'Problems/Square-Matrix-Multiply.js',
  stageType: 'matrix-grid',
  summary:
    'Multiplies n×n square matrices (standard O(n³) inner product with repo Hadamard-loop view toggle).',
  complexity: {
    timeBest: 'O(n²)',
    timeAverage: 'O(n³)',
    timeWorst: 'O(n³)',
    space: 'O(n²)',
  },
  code: SQUARE_MATRIX_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: PRESETS,
  parseCustomInput: parseSquareMatrixInput,
  createRandomInput: createRandomSquareMatrixInput,
  interactiveOps: [
    {
      id: 'mode-standard',
      label: 'Mode: Standard O(n³)',
      variant: 'primary',
      apply: (current) => ({ ...current, mode: 'standard' }),
    },
    {
      id: 'mode-repo-literal',
      label: 'Mode: Element-wise (Repo)',
      variant: 'outline',
      apply: (current) => ({ ...current, mode: 'repo-literal' }),
    },
  ],
  generateSteps: generateSquareMatrixMultiplySteps,
};
