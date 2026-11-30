import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface MatrixMultiplyInput {
  a: readonly (readonly number[])[];
  b: readonly (readonly number[])[];
}

const MATRIX_MULTIPLY_CODE = [
  'const matrixMultiply = (a, b) => {',
  '  const rowsA = a.length, colsA = a[0].length;',
  '  const rowsB = b.length, colsB = b[0].length;',
  '  if (colsA !== rowsB) throw new Error("Incompatible dimensions");',
  '  const result = Array.from({ length: rowsA }, () => Array(colsB).fill(0));',
  '  for (let i = 0; i < rowsA; i++) {',
  '    for (let j = 0; j < colsB; j++) {',
  '      for (let k = 0; k < colsA; k++) {',
  '        result[i][j] += a[i][k] * b[k][j];',
  '      }',
  '    }',
  '  }',
  '  return result;',
  '};',
].join('\n');

const DEFAULT_INPUT: MatrixMultiplyInput = {
  a: [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  b: [
    [7, 8, 9],
    [10, 11, 12],
  ],
};

const MATRIX_MULTIPLY_PRESETS: readonly InputPreset<MatrixMultiplyInput>[] = [
  {
    id: 'repo-3x2-2x3',
    label: 'Repo Sample (3×2 × 2×3 → 3×3)',
    description: 'Exact matrices A and B from Problems/Matrix-Multiply.js.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'rect-2x3-3x2',
    label: 'Wide × Tall (2×3 × 3×2 → 2×2)',
    description: 'Signed integers showing positive and negative dot-product cancellation.',
    data: {
      a: [
        [2, -1, 3],
        [0, 4, 1],
      ],
      b: [
        [1, 2],
        [3, 0],
        [-2, 5],
      ],
    },
  },
  {
    id: 'proj-3x3-3x1',
    label: 'Matrix × Vector (3×3 × 3×1 → 3×1)',
    description: 'Transforms a 3D column vector through a 3×3 linear operator.',
    data: {
      a: [
        [1, 0, 2],
        [-1, 3, 1],
        [2, 1, 0],
      ],
      b: [[3], [2], [1]],
    },
  },
];

function parseMatrixBlock(rawBlock: string): number[][] | null {
  const rowStrings = rawBlock
    .split(/[;\n]+/)
    .map((r) => r.trim())
    .filter(Boolean);
  if (rowStrings.length === 0 || rowStrings.length > 5) {
    return null;
  }

  const rows: number[][] = [];
  let expectedCols = -1;
  for (const rowStr of rowStrings) {
    const nums = rowStr
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number);
    if (nums.length === 0 || nums.length > 5 || nums.some((n) => !Number.isFinite(n))) {
      return null;
    }
    if (expectedCols === -1) {
      expectedCols = nums.length;
    } else if (nums.length !== expectedCols) {
      return null;
    }
    rows.push(nums);
  }
  return rows;
}

export function parseMatrixMultiplyInput(raw: string): MatrixMultiplyInput | null {
  const parts = raw.split(/[|*]/).map((s) => s.trim());
  if (parts.length !== 2) {
    return null;
  }
  const a = parseMatrixBlock(parts[0] ?? '');
  const b = parseMatrixBlock(parts[1] ?? '');
  if (!a || !b) {
    return null;
  }
  const colsA = a[0]?.length ?? 0;
  if (colsA === 0 || colsA !== b.length) {
    return null;
  }
  return { a, b };
}

export function createRandomMatrixMultiplyInput(): MatrixMultiplyInput {
  const rowsA = Math.random() < 0.5 ? 2 : 3;
  const colsA = Math.random() < 0.5 ? 2 : 3;
  const colsB = Math.random() < 0.5 ? 2 : 3;

  const randVal = () => Math.floor(Math.random() * 11) - 3;

  const a = Array.from({ length: rowsA }, () => Array.from({ length: colsA }, randVal));
  const b = Array.from({ length: colsA }, () => Array.from({ length: colsB }, randVal));
  return { a, b };
}

export function generateMatrixMultiplySteps(
  input: MatrixMultiplyInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const A = input.a.map((row) => [...row]);
  const B = input.b.map((row) => [...row]);
  const rowsA = A.length;
  const colsA = A[0]?.length ?? 0;
  const rowsB = B.length;
  const colsB = B[0]?.length ?? 0;

  if (rowsA === 0 || colsA === 0 || rowsB === 0 || colsB === 0 || colsA !== rowsB) {
    return [
      {
        id: 0,
        payload: {
          kind: 'matrix-grid',
          tables: [],
          summary: { Error: `Incompatible dimensions (${rowsA}×${colsA} vs ${rowsB}×${colsB})` },
        },
        highlights: {},
        activeLines: [4],
        explanation: 'Matrix dimensions are incompatible for A × B.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const C = Array.from({ length: rowsA }, () => Array<number>(colsB).fill(0));
  const completedCells = new Set<string>();
  const steps: VisualizationStep<MatrixGridPayload>[] = [];
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const buildTables = (
    activeI: number | null,
    activeJ: number | null,
    activeK: number | null,
    targetDone = false
  ): MatrixTableItem[] => {
    const aStates: Record<string, SemanticVizState> = {};
    if (activeI !== null) {
      for (let col = 0; col < colsA; col++) {
        aStates[`${activeI},${col}`] = col === activeK ? 'active' : 'compare';
      }
    }

    const bStates: Record<string, SemanticVizState> = {};
    if (activeJ !== null) {
      for (let row = 0; row < rowsB; row++) {
        bStates[`${row},${activeJ}`] = row === activeK ? 'pivot' : 'compare';
      }
    }

    const cStates: Record<string, SemanticVizState> = {};
    for (const key of completedCells) {
      cStates[key] = 'sorted';
    }
    if (activeI !== null && activeJ !== null) {
      cStates[`${activeI},${activeJ}`] = targetDone ? 'found' : 'swap';
    }

    return [
      {
        id: 'matrix-a',
        label: `Matrix A (${rowsA} × ${colsA})`,
        rowHeaders: Array.from({ length: rowsA }, (_, i) => `r${i}`),
        colHeaders: Array.from({ length: colsA }, (_, c) => `k${c}`),
        cells: A.map((r) => [...r]),
        cellStates: aStates,
      },
      {
        id: 'matrix-b',
        label: `Matrix B (${rowsB} × ${colsB})`,
        rowHeaders: Array.from({ length: rowsB }, (_, r) => `k${r}`),
        colHeaders: Array.from({ length: colsB }, (_, j) => `c${j}`),
        cells: B.map((r) => [...r]),
        cellStates: bStates,
      },
      {
        id: 'matrix-c',
        label: `Product C = A × B (${rowsA} × ${colsB})`,
        rowHeaders: Array.from({ length: rowsA }, (_, i) => `r${i}`),
        colHeaders: Array.from({ length: colsB }, (_, j) => `c${j}`),
        cells: C.map((r) => [...r]),
        cellStates: cStates,
      },
    ];
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables(null, null, null),
      summary: {
        Dimensions: `${rowsA}×${colsA} · ${rowsB}×${colsB} → ${rowsA}×${colsB}`,
        Multiplications: 0,
      },
    },
    highlights: {},
    activeLines: [2, 3, 5],
    explanation: `Initialize ${rowsA}×${colsB} zero-filled result matrix C for A (${rowsA}×${colsA}) × B (${rowsB}×${colsB}).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < rowsA; i++) {
    for (let j = 0; j < colsB; j++) {
      const terms: string[] = [];
      for (let k = 0; k < colsA; k++) {
        const aVal = A[i]?.[k] ?? 0;
        const bVal = B[k]?.[j] ?? 0;
        const prod = aVal * bVal;
        const rowC = C[i];
        if (rowC) {
          rowC[j] = (rowC[j] ?? 0) + prod;
        }
        comparisons++;
        arrayAccesses += 3;
        terms.push(`(${aVal}×${bVal})`);

        steps.push({
          id: stepId++,
          payload: {
            kind: 'matrix-grid',
            tables: buildTables(i, j, k, k === colsA - 1),
            summary: {
              Target: `C[${i}][${j}]`,
              Term: `A[${i}][${k}]·B[${k}][${j}] = ${aVal}·${bVal} = ${prod}`,
              Accum: C[i]?.[j] ?? 0,
              Ops: comparisons,
            },
          },
          highlights: {},
          activeLines: [8, 9],
          explanation: `C[${i}][${j}] += A[${i}][${k}] × B[${k}][${j}] → +(${aVal} × ${bVal} = ${prod}); partial sum = ${C[i]?.[j] ?? 0}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: k === colsA - 1 ? 'found' : 'compare',
            valueNorm: Math.max(0.15, Math.min(1, (i * colsB + j + 1) / (rowsA * colsB))),
          },
        });
      }

      completedCells.add(`${i},${j}`);
      steps.push({
        id: stepId++,
        payload: {
          kind: 'matrix-grid',
          tables: buildTables(i, j, null, true),
          summary: {
            Finalized: `C[${i}][${j}] = ${C[i]?.[j] ?? 0}`,
            DotProduct: terms.join(' + '),
          },
        },
        highlights: {},
        activeLines: [7, 10],
        explanation: `Finalized C[${i}][${j}] = ${terms.join(' + ')} = ${C[i]?.[j] ?? 0}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    }
  }

  const finalStates: Record<string, SemanticVizState> = {};
  for (let i = 0; i < rowsA; i++) {
    for (let j = 0; j < colsB; j++) {
      finalStates[`${i},${j}`] = 'found';
    }
  }

  const finalTables = buildTables(null, null, null);
  if (finalTables[2]) {
    finalTables[2].cellStates = finalStates;
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: finalTables,
      summary: {
        Status: 'Complete',
        Dimensions: `${rowsA}×${colsB}`,
        ScalarMuls: comparisons,
      },
    },
    highlights: {},
    activeLines: [13],
    explanation: `Complete! Computed C = A × B (${rowsA}×${colsB}) using ${comparisons} scalar multiplications.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const matrixMultiplyDefinition: AlgorithmDefinition<MatrixMultiplyInput, MatrixGridPayload> =
  {
    id: 'P22',
    slug: 'matrix-multiply',
    name: 'Rectangular Matrix Multiply',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    paradigm: 'Comparison / Scan',
    source: 'repo',
    repoPath: 'Problems/Matrix-Multiply.js',
    stageType: 'matrix-grid',
    summary:
      'Computes C = A × B by sweeping inner dot-products across row i of A and column j of B.',
    complexity: {
      timeBest: 'O(rA·cB·cA)',
      timeAverage: 'O(rA·cB·cA)',
      timeWorst: 'O(rA·cB·cA)',
      space: 'O(rA·cB)',
    },
    code: MATRIX_MULTIPLY_CODE,
    defaultInput: DEFAULT_INPUT,
    presets: MATRIX_MULTIPLY_PRESETS,
    parseCustomInput: parseMatrixMultiplyInput,
    createRandomInput: createRandomMatrixMultiplyInput,
    generateSteps: generateMatrixMultiplySteps,
  };
