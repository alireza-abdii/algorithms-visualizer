import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface BlockMatrixInput {
  a: readonly (readonly number[])[];
  b: readonly (readonly number[])[];
}

const BLOCK_RECURSIVE_CODE = [
  'const squareMatrixMultiplyRecursive = (A, B) => {',
  '  const n = A.length;',
  '  if (n === 1) return [[A[0][0] * B[0][0]]];',
  '  const mid = Math.floor(n / 2);',
  '  // Partition A -> A11, A12, A21, A22 and B -> B11, B12, B21, B22',
  '  const C11 = addMatrices(mult(A11, B11), mult(A12, B21));',
  '  const C12 = addMatrices(mult(A11, B12), mult(A12, B22));',
  '  const C21 = addMatrices(mult(A21, B11), mult(A22, B21));',
  '  const C22 = addMatrices(mult(A21, B12), mult(A22, B22));',
  '  return combineMatrices(C11, C12, C21, C22);',
  '};',
].join('\n');

const REPO_A_4X4 = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
];

const REPO_B_4X4 = [
  [16, 15, 14, 13],
  [12, 11, 10, 9],
  [8, 7, 6, 5],
  [4, 3, 2, 1],
];

const DEFAULT_INPUT: BlockMatrixInput = {
  a: REPO_A_4X4,
  b: REPO_B_4X4,
};

const PRESETS: readonly InputPreset<BlockMatrixInput>[] = [
  {
    id: 'repo-4x4',
    label: 'Repo Sample (4×4 · 64 leaf muls)',
    description:
      'Exact 4×4 matrices from Square-Matrix-Multiply-Recursive.js (8 blocks → 64 1×1 muls).',
    data: DEFAULT_INPUT,
  },
  {
    id: 'block-2x2',
    label: 'Base Split (2×2 · 8 leaf muls)',
    description: 'Compact 2×2 trace showing all 8 recursive quadrant calls cleanly.',
    data: {
      a: [
        [1, 2],
        [3, 4],
      ],
      b: [
        [5, 6],
        [7, 8],
      ],
    },
  },
  {
    id: 'quadrant-swap-4x4',
    label: 'Block Swap Operator (4×4)',
    description: 'Swaps top and bottom halves so quadrant assembly into C11..C22 stands out.',
    data: {
      a: [
        [2, 1, 0, 0],
        [0, 3, 0, 0],
        [0, 0, 4, 1],
        [0, 0, 1, 2],
      ],
      b: [
        [0, 0, 1, 0],
        [0, 0, 0, 1],
        [1, 0, 0, 0],
        [0, 1, 0, 0],
      ],
    },
  },
];

function parsePow2Square(rawBlock: string): number[][] | null {
  const rowStrings = rawBlock
    .split(/[;\n]+/)
    .map((r) => r.trim())
    .filter(Boolean);
  const n = rowStrings.length;
  if (n !== 2 && n !== 4) {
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

export function parseBlockMatrixInput(raw: string): BlockMatrixInput | null {
  const parts = raw.split(/[|*]/).map((s) => s.trim());
  if (parts.length !== 2) return null;
  const a = parsePow2Square(parts[0] ?? '');
  const b = parsePow2Square(parts[1] ?? '');
  if (!a || !b || a.length !== b.length) return null;
  return { a, b };
}

export function createRandomBlockMatrixInput(): BlockMatrixInput {
  const n = 4;
  const rand = () => Math.floor(Math.random() * 9) + 1;
  return {
    a: Array.from({ length: n }, () => Array.from({ length: n }, rand)),
    b: Array.from({ length: n }, () => Array.from({ length: n }, rand)),
  };
}

interface SubCallStatus {
  target: string;
  formula: string;
  status: string;
  state: SemanticVizState;
}

export function generateBlockMatrixSteps(
  input: BlockMatrixInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const A = input.a.map((r) => [...r]);
  const B = input.b.map((r) => [...r]);
  const n = A.length;
  const C = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  let comparisons = 0;
  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;
  let recursionDepth = 0;

  const callRows: SubCallStatus[] = [
    { target: 'C11 (1)', formula: 'A11·B11', status: 'queued', state: 'default' },
    { target: 'C11 (2)', formula: 'A12·B21', status: 'queued', state: 'default' },
    { target: 'C12 (1)', formula: 'A11·B12', status: 'queued', state: 'default' },
    { target: 'C12 (2)', formula: 'A12·B22', status: 'queued', state: 'default' },
    { target: 'C21 (1)', formula: 'A21·B11', status: 'queued', state: 'default' },
    { target: 'C21 (2)', formula: 'A22·B21', status: 'queued', state: 'default' },
    { target: 'C22 (1)', formula: 'A21·B12', status: 'queued', state: 'default' },
    { target: 'C22 (2)', formula: 'A22·B22', status: 'queued', state: 'default' },
  ];

  const markBlock = (
    r0: number,
    c0: number,
    size: number,
    tone: SemanticVizState
  ): Record<string, SemanticVizState> => {
    const map: Record<string, SemanticVizState> = {};
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        map[`${r},${c}`] =
          r >= r0 && r < r0 + size && c >= c0 && c < c0 + size ? tone : 'eliminated';
      }
    }
    return map;
  };

  const buildTables = (
    aStates: Record<string, SemanticVizState>,
    bStates: Record<string, SemanticVizState>,
    cStates: Record<string, SemanticVizState>
  ): MatrixTableItem[] => {
    const headers = Array.from({ length: n }, (_, i) => String(i));
    const trackerStates: Record<string, SemanticVizState> = {};
    callRows.forEach((row, rIdx) => {
      trackerStates[`${rIdx},0`] = row.state;
      trackerStates[`${rIdx},1`] = row.state;
      trackerStates[`${rIdx},2`] = row.state;
    });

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
        label: `Product C = combine(C11..C22)`,
        rowHeaders: headers,
        colHeaders: headers,
        cells: C.map((r) => [...r]),
        cellStates: cStates,
      },
      {
        id: 'calls',
        label: 'Top-Level 8 Quadrant Sub-Multiplications',
        colHeaders: ['Quadrant', 'Recursive Call', 'State'],
        cells: callRows.map((row) => [row.target, row.formula, row.status]),
        cellStates: trackerStates,
      },
    ];
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables({}, {}, {}),
      summary: {
        Dimension: `${n}×${n}`,
        CallsPerSplit: 8,
        LeafMuls: 0,
      },
    },
    highlights: {},
    activeLines: [1, 4],
    explanation: `Partition ${n}×${n} matrices A and B into ${n / 2}×${n / 2} quadrants (A11..A22, B11..B22) across 8 recursive calls.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const completedC = new Set<string>();
  const getCompletedCStates = (override?: Record<string, SemanticVizState>) => {
    const map: Record<string, SemanticVizState> = {};
    for (const k of completedC) map[k] = 'sorted';
    if (override) Object.assign(map, override);
    return map;
  };

  const multRecursive = (
    ar: number,
    ac: number,
    br: number,
    bc: number,
    cr: number,
    cc: number,
    size: number,
    topCallIdx: number | null,
    label: string
  ): number[][] => {
    recursionDepth++;
    if (size === 1) {
      const aVal = A[ar]?.[ac] ?? 0;
      const bVal = B[br]?.[bc] ?? 0;
      const prod = aVal * bVal;
      comparisons++;
      arrayAccesses += 2;
      const rowC = C[cr];
      if (rowC) rowC[cc] = (rowC[cc] ?? 0) + prod;
      swaps++;

      const aMap = markBlock(ar, ac, 1, 'active');
      const bMap = markBlock(br, bc, 1, 'pivot');
      const cMap = getCompletedCStates({ [`${cr},${cc}`]: 'compare' });

      steps.push({
        id: stepId++,
        payload: {
          kind: 'matrix-grid',
          tables: buildTables(aMap, bMap, cMap),
          summary: {
            Call: label,
            BaseCase: `${aVal} × ${bVal} = ${prod}`,
            LeafMuls: comparisons,
          },
        },
        highlights: {},
        activeLines: [3],
        explanation: `${label} (n=1 leaf): C[${cr}][${cc}] += A[${ar}][${ac}] (${aVal}) × B[${br}][${bc}] (${bVal}) = ${prod} (accum = ${C[cr]?.[cc] ?? 0}).`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          steps: stepId,
          recursionDepth,
        }),
        soundEvent: { type: 'compare', valueNorm: Math.min(1, comparisons / n ** 3) },
      });

      recursionDepth--;
      return [[prod]];
    }

    const half = size / 2;

    if (size === n && topCallIdx === null) {
      // Root level: explicitly mark the 8 quadrant tasks
      const quadrantTasks: {
        callIdx: number;
        name: string;
        ar: number;
        ac: number;
        br: number;
        bc: number;
        cr: number;
        cc: number;
        line: number;
        pairDone: boolean;
      }[] = [
        {
          callIdx: 0,
          name: 'A11·B11',
          ar: 0,
          ac: 0,
          br: 0,
          bc: 0,
          cr: 0,
          cc: 0,
          line: 6,
          pairDone: false,
        },
        {
          callIdx: 1,
          name: 'A12·B21',
          ar: 0,
          ac: half,
          br: half,
          bc: 0,
          cr: 0,
          cc: 0,
          line: 6,
          pairDone: true,
        },
        {
          callIdx: 2,
          name: 'A11·B12',
          ar: 0,
          ac: 0,
          br: 0,
          bc: half,
          cr: 0,
          cc: half,
          line: 7,
          pairDone: false,
        },
        {
          callIdx: 3,
          name: 'A12·B22',
          ar: 0,
          ac: half,
          br: half,
          bc: half,
          cr: 0,
          cc: half,
          line: 7,
          pairDone: true,
        },
        {
          callIdx: 4,
          name: 'A21·B11',
          ar: half,
          ac: 0,
          br: 0,
          bc: 0,
          cr: half,
          cc: 0,
          line: 8,
          pairDone: false,
        },
        {
          callIdx: 5,
          name: 'A22·B21',
          ar: half,
          ac: half,
          br: half,
          bc: 0,
          cr: half,
          cc: 0,
          line: 8,
          pairDone: true,
        },
        {
          callIdx: 6,
          name: 'A21·B12',
          ar: half,
          ac: 0,
          br: 0,
          bc: half,
          cr: half,
          cc: half,
          line: 9,
          pairDone: false,
        },
        {
          callIdx: 7,
          name: 'A22·B22',
          ar: half,
          ac: half,
          br: half,
          bc: half,
          cr: half,
          cc: half,
          line: 9,
          pairDone: true,
        },
      ];

      for (const task of quadrantTasks) {
        const row = callRows[task.callIdx];
        if (row) {
          row.status = 'running';
          row.state = 'active';
        }
        steps.push({
          id: stepId++,
          payload: {
            kind: 'matrix-grid',
            tables: buildTables(
              markBlock(task.ar, task.ac, half, 'active'),
              markBlock(task.br, task.bc, half, 'pivot'),
              getCompletedCStates(
                Object.fromEntries(
                  Array.from({ length: half * half }, (_, k) => [
                    `${task.cr + Math.floor(k / half)},${task.cc + (k % half)}`,
                    'swap' as SemanticVizState,
                  ])
                )
              )
            ),
            summary: {
              ActiveCall: `${task.name} → ${row?.target ?? ''}`,
              LeafMuls: comparisons,
            },
          },
          highlights: {},
          activeLines: [task.line],
          explanation: `Recurse ${task.name} into quadrant ${row?.target ?? ''}.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            arrayAccesses,
            steps: stepId,
            recursionDepth,
          }),
        });

        multRecursive(
          task.ar,
          task.ac,
          task.br,
          task.bc,
          task.cr,
          task.cc,
          half,
          task.callIdx,
          task.name
        );

        if (row) {
          row.status = 'done';
          row.state = 'sorted';
        }

        if (task.pairDone) {
          for (let r = task.cr; r < task.cr + half; r++) {
            for (let c = task.cc; c < task.cc + half; c++) {
              completedC.add(`${r},${c}`);
            }
          }
          const quadName = row?.target.split(' ')[0] ?? 'Quadrant';
          steps.push({
            id: stepId++,
            payload: {
              kind: 'matrix-grid',
              tables: buildTables(
                markBlock(0, 0, n, 'default'),
                markBlock(0, 0, n, 'default'),
                getCompletedCStates(
                  Object.fromEntries(
                    Array.from({ length: half * half }, (_, k) => [
                      `${task.cr + Math.floor(k / half)},${task.cc + (k % half)}`,
                      'found' as SemanticVizState,
                    ])
                  )
                )
              ),
              summary: {
                Added: `${quadName} complete`,
                LeafMuls: comparisons,
              },
            },
            highlights: {},
            activeLines: [task.line],
            explanation: `addMatrices finalized quadrant ${quadName}.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              arrayAccesses,
              steps: stepId,
              recursionDepth,
            }),
            soundEvent: { type: 'found', valueNorm: 0.7 },
          });
        }
      }
      recursionDepth--;
      return C.map((r) => [...r]);
    }

    // Inner recursive level (e.g. 2x2 sub-block inside 4x4)
    const pairs: [number, number, number, number, number, number][] = [
      [ar, ac, br, bc, cr, cc],
      [ar, ac + half, br + half, bc, cr, cc],
      [ar, ac, br, bc + half, cr, cc + half],
      [ar, ac + half, br + half, bc + half, cr, cc + half],
      [ar + half, ac, br, bc, cr + half, cc],
      [ar + half, ac + half, br + half, bc, cr + half, cc],
      [ar + half, ac, br, bc + half, cr + half, cc + half],
      [ar + half, ac + half, br + half, bc + half, cr + half, cc + half],
    ];

    for (const [sar, sac, sbr, sbc, scr, scc] of pairs) {
      multRecursive(sar, sac, sbr, sbc, scr, scc, half, topCallIdx, label);
    }

    recursionDepth--;
    return C.map((r) => [...r]);
  };

  multRecursive(0, 0, 0, 0, 0, 0, n, null, 'root');

  const finalCStates: Record<string, SemanticVizState> = {};
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      finalCStates[`${r},${c}`] = 'found';
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildTables({}, {}, finalCStates),
      summary: {
        Status: 'Combined C11..C22',
        TotalLeafMuls: `${comparisons} (= ${n}³)`,
      },
    },
    highlights: {},
    activeLines: [10],
    explanation: `Complete! combineMatrices(C11, C12, C21, C22) assembled the ${n}×${n} product in ${comparisons} 1×1 multiplications (still Θ(n³) from 8 recursive subcalls).`,
    metrics: createMetricSnapshot({
      comparisons,
      swaps,
      arrayAccesses,
      steps: stepId,
      recursionDepth: 0,
    }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const squareMatrixMultiplyRecursiveDefinition: AlgorithmDefinition<
  BlockMatrixInput,
  MatrixGridPayload
> = {
  id: 'P24',
  slug: 'square-matrix-multiply-recursive',
  name: 'Recursive Block Matrix Multiply',
  category: 'divide-and-conquer',
  subcategory: 'Divide & Conquer & Matrix Algebra',
  paradigm: 'Divide & Conquer',
  source: 'repo',
  repoPath: 'Problems/Square-Matrix-Multiply-Recursive.js',
  stageType: 'matrix-grid',
  summary: 'Splits 2^k×2^k matrices into quadrants and executes 8 recursive block multiplications.',
  complexity: {
    timeBest: 'O(n³)',
    timeAverage: 'O(n³)',
    timeWorst: 'O(n³)',
    space: 'O(n²)',
  },
  code: BLOCK_RECURSIVE_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: PRESETS,
  parseCustomInput: parseBlockMatrixInput,
  createRandomInput: createRandomBlockMatrixInput,
  generateSteps: generateBlockMatrixSteps,
};
