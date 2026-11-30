import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ChessboardPayload,
  ChessQueen,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const N_QUEENS_CODE = [
  'const solveNQueens = (n) => {',
  '  const cols = new Set(), diag1 = new Set(), diag2 = new Set();',
  '  const queens = [];',
  '  const backtrack = (row) => {',
  '    if (row === n) return true;',
  '    for (let col = 0; col < n; col++) {',
  '      if (cols.has(col) || diag1.has(row - col) || diag2.has(row + col)) continue;',
  '      cols.add(col); diag1.add(row - col); diag2.add(row + col);',
  '      queens.push({ row, col });',
  '      if (backtrack(row + 1)) return true;',
  '      queens.pop();',
  '      cols.delete(col); diag1.delete(row - col); diag2.delete(row + col);',
  '    }',
  '    return false;',
  '  };',
  '  return backtrack(0) ? queens : [];',
  '};',
].join('\n');

const PRESETS: readonly InputPreset<number>[] = [
  {
    id: 'n-4',
    label: '4-Queens (Classic Backtrack Trace)',
    description:
      'Compact 4×4 board showing dead-end pruning on row 0 col 0 before finding [(0,1),(1,3),(2,0),(3,2)].',
    data: 4,
  },
  {
    id: 'n-5',
    label: '5-Queens Board (N = 5)',
    description:
      'Clean 5×5 placement sequence finding the first lexicographic non-attacking layout.',
    data: 5,
  },
  {
    id: 'n-6',
    label: '6-Queens Deep Search (N = 6)',
    description:
      'Substantial recursive backtracking across 6 rows before discovering [(0,1),(1,3),(2,5),(3,0),(4,2),(5,4)].',
    data: 6,
  },
  {
    id: 'n-8',
    label: 'Standard 8-Queens (N = 8)',
    description: 'Full 8×8 chessboard solved via backtracking constraint pruning.',
    data: 8,
  },
];

export function parseNQueensInput(raw: string): number | null {
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < 4 || n > 8) {
    return null;
  }
  return n;
}

export function createRandomNQueensInput(): number {
  const sizes = [4, 5, 6, 8];
  return sizes[Math.floor(Math.random() * sizes.length)]!;
}

function computeAttackedCells(
  n: number,
  queens: readonly { row: number; col: number }[]
): string[] {
  const attacked = new Set<string>();
  for (const q of queens) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (r === q.row && c === q.col) continue;
        if (r === q.row || c === q.col || Math.abs(r - q.row) === Math.abs(c - q.col)) {
          attacked.add(`${r},${c}`);
        }
      }
    }
  }
  return Array.from(attacked);
}

export function generateNQueensSteps(
  input: number
): readonly VisualizationStep<ChessboardPayload>[] {
  const n = Math.max(4, Math.min(8, Math.floor(input)));
  const steps: VisualizationStep<ChessboardPayload>[] = [];

  const cols = new Set<number>();
  const diag1 = new Set<number>();
  const diag2 = new Set<number>();
  const placed: { row: number; col: number }[] = [];

  let comparisons = 0;
  let swaps = 0; // queen placements + backtracks
  let stepId = 0;
  const detailedConflicts = n <= 5;

  const snapshotQueens = (
    overrideLastState?: SemanticVizState,
    extraQueen?: ChessQueen
  ): ChessQueen[] => {
    const out: ChessQueen[] = placed.map((q, idx) => ({
      row: q.row,
      col: q.col,
      state: idx === placed.length - 1 && overrideLastState ? overrideLastState : 'sorted',
    }));
    if (extraQueen) out.push(extraQueen);
    return out;
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'chessboard',
      size: n,
      queens: [],
      attackedCells: [],
    },
    highlights: {},
    activeLines: [1, 2, 3],
    explanation: `Initialize ${n}×${n} board with empty column and diagonal conflict sets (col, row-col, row+col).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const backtrack = (row: number): boolean => {
    if (row === n) {
      return true;
    }

    for (let col = 0; col < n; col++) {
      comparisons++;
      const conflict = cols.has(col) || diag1.has(row - col) || diag2.has(row + col);

      if (conflict) {
        if (detailedConflicts || col === n - 1) {
          steps.push({
            id: stepId++,
            payload: {
              kind: 'chessboard',
              size: n,
              queens: snapshotQueens(undefined, { row, col, state: 'swap' }),
              attackedCells: computeAttackedCells(n, placed),
            },
            highlights: { [`${row},${col}`]: 'swap' },
            activeLines: [7],
            explanation: `Conflict testing (r${row}, c${col}): square threatened by an existing queen's column or diagonal → prune.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              steps: stepId,
              recursionDepth: row + 1,
            }),
          });
        }
        continue;
      }

      cols.add(col);
      diag1.add(row - col);
      diag2.add(row + col);
      placed.push({ row, col });
      swaps++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'chessboard',
          size: n,
          queens: snapshotQueens('active'),
          attackedCells: computeAttackedCells(n, placed),
        },
        highlights: { [`${row},${col}`]: 'active' },
        activeLines: [8, 9, 10],
        explanation: `Place Queen #${placed.length} at (r${row}, c${col}) — safe! Update attacked rays and descend to row ${row + 1}.`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          steps: stepId,
          recursionDepth: row + 1,
        }),
        soundEvent: { type: 'compare', valueNorm: (row + 1) / n },
      });

      if (backtrack(row + 1)) {
        return true;
      }

      const popped = placed.pop()!;
      cols.delete(popped.col);
      diag1.delete(popped.row - popped.col);
      diag2.delete(popped.row + popped.col);
      swaps++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'chessboard',
          size: n,
          queens: [...snapshotQueens(), { row: popped.row, col: popped.col, state: 'swap' }],
          attackedCells: computeAttackedCells(n, placed),
        },
        highlights: { [`${popped.row},${popped.col}`]: 'swap' },
        activeLines: [11, 12],
        explanation: `Dead end below row ${popped.row + 1}! Backtrack: remove Queen from (r${popped.row}, c${popped.col}) and try next column.`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId, recursionDepth: row }),
        soundEvent: { type: 'swap', valueNorm: Math.max(0.15, row / n) },
      });
    }

    return false;
  };

  const solved = backtrack(0);

  if (solved) {
    const solvedQueens: ChessQueen[] = placed.map((q) => ({
      row: q.row,
      col: q.col,
      state: 'found',
    }));
    const highlights: Record<string, SemanticVizState> = {};
    for (const q of solvedQueens) {
      highlights[`${q.row},${q.col}`] = 'found';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'chessboard',
        size: n,
        queens: solvedQueens,
        attackedCells: computeAttackedCells(n, placed),
      },
      highlights,
      activeLines: [5, 16],
      explanation: `Complete! Found valid ${n}-Queens solution: ${placed.map((q) => `(r${q.row},c${q.col})`).join(', ')}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId, recursionDepth: 0 }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
  }

  return steps;
}

export const nQueensDefinition: AlgorithmDefinition<number, ChessboardPayload> = {
  id: 'P42',
  slug: 'n-queens',
  name: 'N-Queens Backtracking',
  category: 'math-backtracking',
  subcategory: 'Recursion, Backtracking & Number Theory',
  paradigm: 'Backtracking & Math',
  source: 'added',
  stageType: 'chessboard',
  summary:
    'Places non-attacking queens row-by-row on an N×N board, pruning diagonal and column conflicts.',
  complexity: {
    timeBest: 'O(N!)',
    timeAverage: 'O(N!)',
    timeWorst: 'O(N!)',
    space: 'O(N²)',
  },
  code: N_QUEENS_CODE,
  defaultInput: 4,
  presets: PRESETS,
  parseCustomInput: parseNQueensInput,
  createRandomInput: createRandomNQueensInput,
  generateSteps: generateNQueensSteps,
};
