import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  PathfindingCell,
  PathfindingGridPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface AStarGridInput {
  rows: number;
  cols: number;
  start: readonly [number, number];
  goal: readonly [number, number];
  walls: readonly (readonly [number, number])[];
}

const A_STAR_CODE = [
  'const aStarSearch = (grid, start, goal) => {',
  '  const open = [start];',
  '  const gScore = { [start]: 0 };',
  '  const fScore = { [start]: heuristic(start, goal) };',
  '  const closed = new Set();',
  '',
  '  while (open.length > 0) {',
  '    const current = popLowestF(open, fScore);',
  '    if (current === goal) return reconstructPath(parent, goal);',
  '    closed.add(current);',
  '',
  '    for (const next of neighbors(grid, current)) {',
  '      if (closed.has(next)) continue;',
  '      const tentativeG = gScore[current] + 1;',
  '      if (tentativeG < (gScore[next] ?? Infinity)) {',
  '        parent[next] = current;',
  '        gScore[next] = tentativeG;',
  '        fScore[next] = tentativeG + heuristic(next, goal);',
  '        if (!open.includes(next)) open.push(next);',
  '      }',
  '    }',
  '  }',
  '  return null;',
  '};',
].join('\n');

const DEFAULT_INPUT: AStarGridInput = {
  rows: 6,
  cols: 9,
  start: [2, 1],
  goal: [2, 7],
  walls: [
    [1, 3],
    [1, 4],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
    [4, 4],
    [4, 3],
  ],
};

function keyOf(r: number, c: number): string {
  return `${r}-${c}`;
}

function manhattan(a: readonly [number, number], b: readonly [number, number]): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

export function parseAStarCustomInput(raw: string): AStarGridInput | null {
  const parts = raw.split('|').map((s) => s.trim());
  const dims = (parts[0] ?? '').split(/[,\sx×]+/).map(Number);
  const rows = dims[0] ?? 0;
  const cols = dims[1] ?? 0;
  if (
    !Number.isInteger(rows) ||
    !Number.isInteger(cols) ||
    rows < 3 ||
    rows > 8 ||
    cols < 3 ||
    cols > 12
  ) {
    return null;
  }

  const endPoints = (parts[1] ?? '').split('->').map((p) => p.trim());
  const startPair = (endPoints[0] ?? '').split(/[,\s]+/).map(Number);
  const goalPair = (endPoints[1] ?? '').split(/[,\s]+/).map(Number);
  if (
    startPair.length < 2 ||
    goalPair.length < 2 ||
    startPair.some((v) => !Number.isInteger(v)) ||
    goalPair.some((v) => !Number.isInteger(v))
  ) {
    return null;
  }

  const sr = startPair[0] ?? 0;
  const sc = startPair[1] ?? 0;
  const gr = goalPair[0] ?? 0;
  const gc = goalPair[1] ?? 0;
  if (
    sr < 0 ||
    sr >= rows ||
    sc < 0 ||
    sc >= cols ||
    gr < 0 ||
    gr >= rows ||
    gc < 0 ||
    gc >= cols
  ) {
    return null;
  }

  const walls: [number, number][] = [];
  if (parts[2]) {
    for (const token of parts[2].split(';')) {
      const pair = token
        .trim()
        .split(/[,\s]+/)
        .map(Number);
      const wr = pair[0];
      const wc = pair[1];
      if (
        wr !== undefined &&
        wc !== undefined &&
        Number.isInteger(wr) &&
        Number.isInteger(wc) &&
        wr >= 0 &&
        wr < rows &&
        wc >= 0 &&
        wc < cols &&
        !(wr === sr && wc === sc) &&
        !(wr === gr && wc === gc)
      ) {
        walls.push([wr, wc]);
      }
    }
  }

  return { rows, cols, start: [sr, sc], goal: [gr, gc], walls };
}

export function generateAStarSteps(
  input: AStarGridInput
): readonly VisualizationStep<PathfindingGridPayload>[] {
  const { rows, cols, start, goal, walls } = input;
  const wallSet = new Set(walls.map(([r, c]) => keyOf(r, c)));
  const totalCells = rows * cols;
  const steps: VisualizationStep<PathfindingGridPayload>[] = [];

  const openSet = new Set<string>([keyOf(start[0], start[1])]);
  const closedSet = new Set<string>();
  const parentMap = new Map<string, string>();
  const gScore = new Map<string, number>([[keyOf(start[0], start[1]), 0]]);
  const hScore = new Map<string, number>();
  const fScore = new Map<string, number>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = keyOf(r, c);
      hScore.set(k, manhattan([r, c], goal));
    }
  }
  const startKey = keyOf(start[0], start[1]);
  const goalKey = keyOf(goal[0], goal[1]);
  fScore.set(startKey, hScore.get(startKey) ?? 0);

  let comparisons = 0;
  let stepId = 0;

  const buildGridCells = (
    currentKey?: string,
    pathSet?: Set<string>,
    neighborKey?: string
  ): { cells: PathfindingCell[]; highlights: Record<string, SemanticVizState> } => {
    const cells: PathfindingCell[] = [];
    const highlights: Record<string, SemanticVizState> = {};

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = keyOf(r, c);
        const isWall = wallSet.has(k);
        let state: SemanticVizState = 'default';

        if (!isWall) {
          if (pathSet?.has(k)) {
            state = 'found';
          } else if (k === currentKey) {
            state = 'compare';
          } else if (k === neighborKey) {
            state = 'swap';
          } else if (k === goalKey) {
            state = 'pivot';
          } else if (openSet.has(k)) {
            state = 'active';
          } else if (closedSet.has(k)) {
            state = 'sorted';
          }
        }

        highlights[k] = state;
        const g = gScore.get(k);
        const h = hScore.get(k);
        const f = fScore.get(k);
        cells.push({
          row: r,
          col: c,
          wall: isWall,
          ...(g !== undefined ? { g } : {}),
          ...(h !== undefined ? { h } : {}),
          ...(f !== undefined ? { f } : {}),
          state,
        });
      }
    }

    return { cells, highlights };
  };

  {
    const { cells, highlights } = buildGridCells();
    steps.push({
      id: stepId++,
      payload: { kind: 'pathfinding-grid', rows, cols, cells },
      highlights,
      activeLines: [1, 2, 3, 4, 5],
      explanation: `Initialize A* from Start (${start[0]},${start[1]}) to Goal (${goal[0]},${goal[1]}) with Manhattan heuristic h=${hScore.get(startKey)}.`,
      metrics: createMetricSnapshot({ steps: stepId }),
    });
  }

  const dirs: readonly (readonly [number, number])[] = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];

  while (openSet.size > 0) {
    let currentKey: string | undefined;
    let bestF = Infinity;
    let bestH = Infinity;

    for (const candidate of openSet) {
      const f = fScore.get(candidate) ?? Infinity;
      const h = hScore.get(candidate) ?? Infinity;
      comparisons++;
      if (f < bestF || (f === bestF && h < bestH)) {
        bestF = f;
        bestH = h;
        currentKey = candidate;
      }
    }

    if (!currentKey) {
      break;
    }

    const [crStr, ccStr] = currentKey.split('-');
    const cr = Number(crStr);
    const cc = Number(ccStr);

    if (currentKey === goalKey) {
      const pathSet = new Set<string>();
      let trace: string | undefined = goalKey;
      while (trace) {
        pathSet.add(trace);
        trace = parentMap.get(trace);
      }

      const { cells, highlights } = buildGridCells(undefined, pathSet);
      steps.push({
        id: stepId++,
        payload: { kind: 'pathfinding-grid', rows, cols, cells },
        highlights,
        activeLines: [9],
        explanation: `Goal (${goal[0]},${goal[1]}) popped with minimum f=${bestF}! Shortest path has length ${pathSet.size - 1} steps.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return steps;
    }

    openSet.delete(currentKey);
    closedSet.add(currentKey);

    {
      const { cells, highlights } = buildGridCells(currentKey);
      steps.push({
        id: stepId++,
        payload: { kind: 'pathfinding-grid', rows, cols, cells },
        highlights,
        activeLines: [8, 10],
        explanation: `Pop lowest f=${bestF} node (${cr},${cc}) (g=${gScore.get(currentKey)}, h=${hScore.get(currentKey)}) and move to closed set.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: {
          type: 'compare',
          valueNorm: Math.min(1, closedSet.size / totalCells),
        },
      });
    }

    for (const [dr, dc] of dirs) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) {
        continue;
      }
      const nextKey = keyOf(nr, nc);
      if (wallSet.has(nextKey) || closedSet.has(nextKey)) {
        continue;
      }

      const tentativeG = (gScore.get(currentKey) ?? 0) + 1;
      const prevG = gScore.get(nextKey) ?? Infinity;
      comparisons++;

      if (tentativeG < prevG) {
        parentMap.set(nextKey, currentKey);
        gScore.set(nextKey, tentativeG);
        const h = hScore.get(nextKey) ?? 0;
        const f = tentativeG + h;
        fScore.set(nextKey, f);
        openSet.add(nextKey);

        const { cells, highlights } = buildGridCells(currentKey, undefined, nextKey);
        steps.push({
          id: stepId++,
          payload: { kind: 'pathfinding-grid', rows, cols, cells },
          highlights,
          activeLines: [14, 15, 16, 17, 18, 19],
          explanation: `Relax neighbor (${nr},${nc}): g=${tentativeG}, h=${h} → f=${f}; add/update in open frontier.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: {
            type: nextKey === goalKey ? 'found' : 'swap',
            valueNorm: Math.min(1, closedSet.size / totalCells),
          },
        });
      }
    }
  }

  const { cells, highlights } = buildGridCells();
  steps.push({
    id: stepId++,
    payload: { kind: 'pathfinding-grid', rows, cols, cells },
    highlights,
    activeLines: [23],
    explanation: `Open frontier exhausted — Goal (${goal[0]},${goal[1]}) is unreachable due to walls.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 0.2 },
  });

  return steps;
}

export const aStarSearchDefinition: AlgorithmDefinition<AStarGridInput, PathfindingGridPayload> = {
  id: 'G04',
  slug: 'a-star-search',
  name: 'A* Heuristic Search',
  category: 'graphs',
  subcategory: 'Graph & Heuristic Search',
  source: 'added',
  stageType: 'pathfinding-grid',
  summary:
    'Guides shortest-path exploration using f(n) = g(n) + h(n) admissible heuristic priority.',
  complexity: {
    timeBest: 'O(E)',
    timeAverage: 'O(E log V)',
    timeWorst: 'O(E log V)',
    space: 'O(V)',
  },
  code: A_STAR_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'u-barrier',
      label: 'U-Wall Heuristic Detour',
      description:
        'Greedy heuristic initially enters the U-pocket before backtracking optimally around the wall.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'winding-maze',
      label: 'Winding Obstacle Corridor',
      description: 'Dual vertical barriers test f = g + h path optimality across 54 cells.',
      data: {
        rows: 6,
        cols: 9,
        start: [0, 0],
        goal: [5, 8],
        walls: [
          [0, 3],
          [1, 3],
          [2, 3],
          [3, 3],
          [4, 3],
          [1, 6],
          [2, 6],
          [3, 6],
          [4, 6],
          [5, 6],
        ],
      },
    },
    {
      id: 'open-field',
      label: 'Minimal Obstacles (Direct)',
      description: 'Mostly open space showing how Manhattan heuristic zeroes straight toward goal.',
      data: {
        rows: 6,
        cols: 9,
        start: [4, 1],
        goal: [1, 7],
        walls: [
          [2, 4],
          [3, 4],
        ],
      },
    },
    {
      id: 'unreachable',
      label: 'Walled-Off Goal (No Path)',
      description: 'Target completely sealed off; open set drains and reports null.',
      data: {
        rows: 6,
        cols: 9,
        start: [2, 1],
        goal: [2, 7],
        walls: [
          [0, 6],
          [1, 6],
          [2, 6],
          [3, 6],
          [4, 6],
          [5, 6],
        ],
      },
    },
  ],
  parseCustomInput: parseAStarCustomInput,
  createRandomInput: (): AStarGridInput => {
    const rows = 6;
    const cols = 9;
    const start: [number, number] = [Math.floor(Math.random() * rows), 0];
    const goal: [number, number] = [Math.floor(Math.random() * rows), cols - 1];
    const walls: [number, number][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (Math.random() < 0.24) {
          walls.push([r, c]);
        }
      }
    }
    return { rows, cols, start, goal, walls };
  },
  generateSteps: generateAStarSteps,
};
