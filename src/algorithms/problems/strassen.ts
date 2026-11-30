import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface StrassenInput {
  a: readonly (readonly number[])[];
  b: readonly (readonly number[])[];
}

const STRASSEN_CODE = [
  'const strassenMultiply = (A, B) => {',
  '  const n = A.length;',
  '  if (n === 1) return [[A[0][0] * B[0][0]]];',
  '  const mid = Math.floor(n / 2);',
  '  // Partition A11..A22 and B11..B22, then compute 7 products:',
  '  const M1 = strassenMultiply(add(A11, A22), add(B11, B22));',
  '  const M2 = strassenMultiply(add(A21, A22), B11);',
  '  const M3 = strassenMultiply(A11, sub(B12, B22));',
  '  const M4 = strassenMultiply(A22, sub(B21, B11));',
  '  const M5 = strassenMultiply(add(A11, A12), B22);',
  '  const M6 = strassenMultiply(sub(A21, A11), add(B11, B12));',
  '  const M7 = strassenMultiply(sub(A12, A22), add(B21, B22));',
  '  const C11 = add(sub(add(M1, M4), M5), M7);',
  '  const C12 = add(M3, M5);',
  '  const C21 = add(M2, M4);',
  '  const C22 = add(sub(add(M1, M3), M2), M6);',
  '  return combineMatrices(C11, C12, C21, C22);',
  '};',
].join('\n');

const REPO_A_2X2 = [
  [1, 2],
  [3, 4],
];

const REPO_B_2X2 = [
  [5, 6],
  [7, 8],
];

const DEFAULT_INPUT: StrassenInput = {
  a: REPO_A_2X2,
  b: REPO_B_2X2,
};

const PRESETS: readonly InputPreset<StrassenInput>[] = [
  {
    id: 'repo-2x2',
    label: 'Repo Sample (2×2 · 7 muls vs 8)',
    description: 'Exact 2×2 matrices from Problems/Strassen.js producing [[19,22],[43,50]].',
    data: DEFAULT_INPUT,
  },
  {
    id: 'compare-4x4',
    label: '4×4 Deep Strassen (49 muls vs 64)',
    description:
      'Same 4×4 matrices from Recursive Block Multiply showing 23.4% scalar multiplication savings.',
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
    },
  },
  {
    id: 'signed-2x2',
    label: 'Signed Cancellation (2×2)',
    description: 'Highlights how algebraic sums/differences inside M1..M7 cancel symmetrically.',
    data: {
      a: [
        [3, -2],
        [1, 4],
      ],
      b: [
        [-1, 5],
        [2, 3],
      ],
    },
  },
];

function parsePow2Matrix(rawBlock: string): number[][] | null {
  const rowStrings = rawBlock
    .split(/[;\n]+/)
    .map((r) => r.trim())
    .filter(Boolean);
  const n = rowStrings.length;
  if (n !== 2 && n !== 4) return null;

  const rows: number[][] = [];
  for (const rowStr of rowStrings) {
    const nums = rowStr
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number);
    if (nums.length !== n || nums.some((v) => !Number.isFinite(v))) return null;
    rows.push(nums);
  }
  return rows;
}

export function parseStrassenInput(raw: string): StrassenInput | null {
  const parts = raw.split(/[|*]/).map((s) => s.trim());
  if (parts.length !== 2) return null;
  const a = parsePow2Matrix(parts[0] ?? '');
  const b = parsePow2Matrix(parts[1] ?? '');
  if (!a || !b || a.length !== b.length) return null;
  return { a, b };
}

export function createRandomStrassenInput(): StrassenInput {
  const n = Math.random() < 0.5 ? 2 : 4;
  const rand = () => Math.floor(Math.random() * 11) - 2;
  return {
    a: Array.from({ length: n }, () => Array.from({ length: n }, rand)),
    b: Array.from({ length: n }, () => Array.from({ length: n }, rand)),
  };
}

function addM(A: number[][], B: number[][]): number[][] {
  return A.map((row, i) => row.map((v, j) => v + (B[i]?.[j] ?? 0)));
}

function subM(A: number[][], B: number[][]): number[][] {
  return A.map((row, i) => row.map((v, j) => v - (B[i]?.[j] ?? 0)));
}

function splitQuadrants(M: number[][]): [number[][], number[][], number[][], number[][]] {
  const mid = M.length / 2;
  const m11 = M.slice(0, mid).map((r) => r.slice(0, mid));
  const m12 = M.slice(0, mid).map((r) => r.slice(mid));
  const m21 = M.slice(mid).map((r) => r.slice(0, mid));
  const m22 = M.slice(mid).map((r) => r.slice(mid));
  return [m11, m12, m21, m22];
}

function combineQuadrants(
  C11: number[][],
  C12: number[][],
  C21: number[][],
  C22: number[][]
): number[][] {
  const half = C11.length;
  const out = Array.from({ length: half * 2 }, () => Array<number>(half * 2).fill(0));
  for (let i = 0; i < half; i++) {
    for (let j = 0; j < half; j++) {
      out[i]![j] = C11[i]?.[j] ?? 0;
      out[i]![j + half] = C12[i]?.[j] ?? 0;
      out[i + half]![j] = C21[i]?.[j] ?? 0;
      out[i + half]![j + half] = C22[i]?.[j] ?? 0;
    }
  }
  return out;
}

function formatBlockValue(M: number[][]): string {
  if (M.length === 1) {
    return String(M[0]?.[0] ?? 0);
  }
  return M.map((r) => `[${r.join(',')}]`).join(' ');
}

interface ProductCard {
  name: string;
  formula: string;
  value: string;
  state: SemanticVizState;
}

export function generateStrassenSteps(
  input: StrassenInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const A = input.a.map((r) => [...r]);
  const B = input.b.map((r) => [...r]);
  const n = A.length;
  const half = n / 2;
  const C: (number | string)[][] = Array.from({ length: n }, () => Array<string>(n).fill('·'));
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  let comparisons = 0; // scalar multiplications (7^log2(n))
  let swaps = 0; // quadrant additions / subtractions
  let arrayAccesses = 0;
  let stepId = 0;

  const naiveMuls = n ** 3;
  const strassenTargetMuls = n === 2 ? 7 : 49;

  const products: ProductCard[] = [
    { name: 'M1', formula: '(A11 + A22)(B11 + B22)', value: '—', state: 'default' },
    { name: 'M2', formula: '(A21 + A22)·B11', value: '—', state: 'default' },
    { name: 'M3', formula: 'A11·(B12 - B22)', value: '—', state: 'default' },
    { name: 'M4', formula: 'A22·(B21 - B11)', value: '—', state: 'default' },
    { name: 'M5', formula: '(A11 + A12)·B22', value: '—', state: 'default' },
    { name: 'M6', formula: '(A21 - A11)(B11 + B12)', value: '—', state: 'default' },
    { name: 'M7', formula: '(A12 - A22)(B21 + B22)', value: '—', state: 'default' },
  ];

  const markQuadrants = (
    quads: readonly ('11' | '12' | '21' | '22')[],
    tone: SemanticVizState
  ): Record<string, SemanticVizState> => {
    const map: Record<string, SemanticVizState> = {};
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const qId = `${r < half ? '1' : '2'}${c < half ? '1' : '2'}` as '11' | '12' | '21' | '22';
        map[`${r},${c}`] = quads.includes(qId) ? tone : 'eliminated';
      }
    }
    return map;
  };

  const buildTables = (
    aQuads: readonly ('11' | '12' | '21' | '22')[],
    bQuads: readonly ('11' | '12' | '21' | '22')[],
    cStates: Record<string, SemanticVizState>
  ): MatrixTableItem[] => {
    const headers = Array.from({ length: n }, (_, i) => String(i));
    const pStates: Record<string, SemanticVizState> = {};
    products.forEach((p, idx) => {
      pStates[`${idx},0`] = p.state;
      pStates[`${idx},1`] = p.state;
      pStates[`${idx},2`] = p.state;
    });

    return [
      {
        id: 'A',
        label: `Matrix A (${n}×${n})`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: A.map((r) => [...r]),
        cellStates: aQuads.length > 0 ? markQuadrants(aQuads, 'active') : {},
      },
      {
        id: 'B',
        label: `Matrix B (${n}×${n})`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: B.map((r) => [...r]),
        cellStates: bQuads.length > 0 ? markQuadrants(bQuads, 'pivot') : {},
      },
      {
        id: 'C',
        label: `Strassen Result C (${n}×${n})`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: C.map((r) => [...r]),
        cellStates: cStates,
      },
      {
        id: 'M',
        label: '7 Strassen Algebraic Products (M1–M7)',
        colHeaders: ['Term', 'Quadrant Formula', 'Result'],
        cells: products.map((p) => [p.name, p.formula, p.value]),
        cellStates: pStates,
      },
    ];
  };

  const evalStrassen = (X: number[][], Y: number[][]): number[][] => {
    if (X.length === 1) {
      comparisons++;
      arrayAccesses += 2;
      return [[(X[0]?.[0] ?? 0) * (Y[0]?.[0] ?? 0)]];
    }
    const [X11, X12, X21, X22] = splitQuadrants(X);
    const [Y11, Y12, Y21, Y22] = splitQuadrants(Y);
    swaps += 10;
    const M1 = evalStrassen(addM(X11, X22), addM(Y11, Y22));
    const M2 = evalStrassen(addM(X21, X22), Y11);
    const M3 = evalStrassen(X11, subM(Y12, Y22));
    const M4 = evalStrassen(X22, subM(Y21, Y11));
    const M5 = evalStrassen(addM(X11, X12), Y22);
    const M6 = evalStrassen(subM(X21, X11), addM(Y11, Y12));
    const M7 = evalStrassen(subM(X12, X22), addM(Y21, Y22));
    swaps += 8;
    const C11 = addM(subM(addM(M1, M4), M5), M7);
    const C12 = addM(M3, M5);
    const C21 = addM(M2, M4);
    const C22 = addM(subM(addM(M1, M3), M2), M6);
    return combineQuadrants(C11, C12, C21, C22);
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables(['11', '12', '21', '22'], ['11', '12', '21', '22'], {}),
      summary: {
        Dimensions: `${n}×${n}`,
        ScalarMuls: `0 / ${strassenTargetMuls}`,
        NaiveBaseline: `${naiveMuls} muls`,
      },
    },
    highlights: {},
    activeLines: [1, 4],
    explanation: `Partition ${n}×${n} matrices A and B into ${half}×${half} quadrants; Strassen needs ${strassenTargetMuls} scalar multiplications instead of ${naiveMuls}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const [A11, A12, A21, A22] = splitQuadrants(A);
  const [B11, B12, B21, B22] = splitQuadrants(B);

  const specs: {
    idx: number;
    line: number;
    aQuads: readonly ('11' | '12' | '21' | '22')[];
    bQuads: readonly ('11' | '12' | '21' | '22')[];
    leftExpr: () => number[][];
    rightExpr: () => number[][];
    addCount: number;
  }[] = [
    {
      idx: 0,
      line: 6,
      aQuads: ['11', '22'],
      bQuads: ['11', '22'],
      leftExpr: () => addM(A11, A22),
      rightExpr: () => addM(B11, B22),
      addCount: 2,
    },
    {
      idx: 1,
      line: 7,
      aQuads: ['21', '22'],
      bQuads: ['11'],
      leftExpr: () => addM(A21, A22),
      rightExpr: () => B11,
      addCount: 1,
    },
    {
      idx: 2,
      line: 8,
      aQuads: ['11'],
      bQuads: ['12', '22'],
      leftExpr: () => A11,
      rightExpr: () => subM(B12, B22),
      addCount: 1,
    },
    {
      idx: 3,
      line: 9,
      aQuads: ['22'],
      bQuads: ['21', '11'],
      leftExpr: () => A22,
      rightExpr: () => subM(B21, B11),
      addCount: 1,
    },
    {
      idx: 4,
      line: 10,
      aQuads: ['11', '12'],
      bQuads: ['22'],
      leftExpr: () => addM(A11, A12),
      rightExpr: () => B22,
      addCount: 1,
    },
    {
      idx: 5,
      line: 11,
      aQuads: ['21', '11'],
      bQuads: ['11', '12'],
      leftExpr: () => subM(A21, A11),
      rightExpr: () => addM(B11, B12),
      addCount: 2,
    },
    {
      idx: 6,
      line: 12,
      aQuads: ['12', '22'],
      bQuads: ['21', '22'],
      leftExpr: () => subM(A12, A22),
      rightExpr: () => addM(B21, B22),
      addCount: 2,
    },
  ];

  const mResults: number[][][] = [];
  for (const spec of specs) {
    const card = products[spec.idx]!;
    card.state = 'active';
    card.value = 'computing...';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'matrix-grid',
        tables: buildTables(spec.aQuads, spec.bQuads, {}),
        summary: {
          ActiveProduct: `${card.name} = ${card.formula}`,
          ScalarMuls: `${comparisons} / ${strassenTargetMuls}`,
          NaiveBaseline: `${naiveMuls}`,
        },
      },
      highlights: {},
      activeLines: [spec.line],
      explanation: `Prepare inputs for ${card.name} = ${card.formula}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    });

    swaps += spec.addCount;
    const mat = evalStrassen(spec.leftExpr(), spec.rightExpr());
    mResults.push(mat);
    card.value = formatBlockValue(mat);
    card.state = 'found';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'matrix-grid',
        tables: buildTables(spec.aQuads, spec.bQuads, {}),
        summary: {
          Computed: `${card.name} = ${card.value}`,
          ScalarMuls: `${comparisons} / ${strassenTargetMuls}`,
          Saved: `${naiveMuls - strassenTargetMuls} muls at end`,
        },
      },
      highlights: {},
      activeLines: [spec.line],
      explanation: `Computed ${card.name} = ${card.value} (cumulative scalar muls = ${comparisons}).`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'found', valueNorm: (spec.idx + 1) / 7 },
    });

    card.state = 'sorted';
  }

  const [M1, M2, M3, M4, M5, M6, M7] = mResults as [
    number[][],
    number[][],
    number[][],
    number[][],
    number[][],
    number[][],
    number[][],
  ];

  const writeCQuadrant = (
    quad: number[][],
    r0: number,
    c0: number,
    tone: SemanticVizState,
    prevStates: Record<string, SemanticVizState>
  ): Record<string, SemanticVizState> => {
    const next = { ...prevStates };
    for (let r = 0; r < half; r++) {
      for (let c = 0; c < half; c++) {
        C[r0 + r]![c0 + c] = quad[r]?.[c] ?? 0;
        next[`${r0 + r},${c0 + c}`] = tone;
      }
    }
    return next;
  };

  let cStates: Record<string, SemanticVizState> = {};

  const C11 = addM(subM(addM(M1, M4), M5), M7);
  swaps += 3;
  cStates = writeCQuadrant(C11, 0, 0, 'found', cStates);
  products[0]!.state = 'pivot';
  products[3]!.state = 'pivot';
  products[4]!.state = 'pivot';
  products[6]!.state = 'pivot';

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables([], [], cStates),
      summary: { Assembling: 'C11 = M1 + M4 - M5 + M7', C11: formatBlockValue(C11) },
    },
    highlights: {},
    activeLines: [13],
    explanation: `Combine C11 = M1 + M4 - M5 + M7 = ${formatBlockValue(C11)}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'compare', valueNorm: 0.7 },
  });

  const resetReadyProducts = () => {
    products.forEach((p) => {
      p.state = 'sorted';
    });
  };

  resetReadyProducts();
  cStates = writeCQuadrant(C11, 0, 0, 'sorted', cStates);
  const C12 = addM(M3, M5);
  swaps += 1;
  cStates = writeCQuadrant(C12, 0, half, 'found', cStates);
  products[2]!.state = 'pivot';
  products[4]!.state = 'pivot';

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables([], [], cStates),
      summary: { Assembling: 'C12 = M3 + M5', C12: formatBlockValue(C12) },
    },
    highlights: {},
    activeLines: [14],
    explanation: `Combine C12 = M3 + M5 = ${formatBlockValue(C12)}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'compare', valueNorm: 0.8 },
  });

  resetReadyProducts();
  cStates = writeCQuadrant(C12, 0, half, 'sorted', cStates);
  const C21 = addM(M2, M4);
  swaps += 1;
  cStates = writeCQuadrant(C21, half, 0, 'found', cStates);
  products[1]!.state = 'pivot';
  products[3]!.state = 'pivot';

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables([], [], cStates),
      summary: { Assembling: 'C21 = M2 + M4', C21: formatBlockValue(C21) },
    },
    highlights: {},
    activeLines: [15],
    explanation: `Combine C21 = M2 + M4 = ${formatBlockValue(C21)}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'compare', valueNorm: 0.88 },
  });

  resetReadyProducts();
  cStates = writeCQuadrant(C21, half, 0, 'sorted', cStates);
  const C22 = addM(subM(addM(M1, M3), M2), M6);
  swaps += 3;
  cStates = writeCQuadrant(C22, half, half, 'found', cStates);
  products[0]!.state = 'pivot';
  products[1]!.state = 'pivot';
  products[2]!.state = 'pivot';
  products[5]!.state = 'pivot';

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables([], [], cStates),
      summary: { Assembling: 'C22 = M1 + M3 - M2 + M6', C22: formatBlockValue(C22) },
    },
    highlights: {},
    activeLines: [16],
    explanation: `Combine C22 = M1 + M3 - M2 + M6 = ${formatBlockValue(C22)}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'found', valueNorm: 0.94 },
  });

  resetReadyProducts();
  const finalStates: Record<string, SemanticVizState> = {};
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      finalStates[`${r},${c}`] = 'found';
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables([], [], finalStates),
      summary: {
        Status: 'Complete',
        StrassenMuls: comparisons,
        NaiveBaseline: naiveMuls,
        SavedMuls: `${naiveMuls - comparisons} (${Math.round(((naiveMuls - comparisons) / naiveMuls) * 100)}%)`,
      },
    },
    highlights: {},
    activeLines: [17],
    explanation: `Strassen complete! Multiplied ${n}×${n} matrices with ${comparisons} scalar multiplications instead of ${naiveMuls} (saving ${naiveMuls - comparisons} muls).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const strassenDefinition: AlgorithmDefinition<StrassenInput, MatrixGridPayload> = {
  id: 'P25',
  slug: 'strassen-multiply',
  name: "Strassen's Matrix Multiply",
  category: 'divide-and-conquer',
  subcategory: 'Divide & Conquer & Matrix Algebra',
  paradigm: 'Divide & Conquer',
  source: 'repo',
  repoPath: 'Problems/Strassen.js',
  stageType: 'matrix-grid',
  summary:
    'Reduces 8 recursive quadrant multiplications to 7 algebraic products M1..M7 for sub-cubic scaling.',
  complexity: {
    timeBest: 'O(n^2.81)',
    timeAverage: 'O(n^2.81)',
    timeWorst: 'O(n^2.81)',
    space: 'O(n²)',
  },
  code: STRASSEN_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: PRESETS,
  parseCustomInput: parseStrassenInput,
  createRandomInput: createRandomStrassenInput,
  generateSteps: generateStrassenSteps,
};
