import {
  createRandomWeightedGraphInput,
  parseWeightedGraphCustomInput,
  REPO_DIAMOND_GRAPH_INPUT,
  type WeightedGraphInput,
} from '@/algorithms/problems/weightedGraphCommon';
import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  MatrixTableItem,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const FLOYD_WARSHALL_CODE = [
  'const floydWarshall = (graph) => {',
  '  const nodes = Object.keys(graph), dist = {};',
  '  for (const i of nodes) {',
  '    dist[i] = {};',
  '    for (const j of nodes) dist[i][j] = i === j ? 0 : (graph[i][j] ?? Infinity);',
  '  }',
  '',
  '  for (const k of nodes) {',
  '    for (const i of nodes) {',
  '      for (const j of nodes) {',
  '        if (dist[i][k] + dist[k][j] < dist[i][j]) {',
  '          dist[i][j] = dist[i][k] + dist[k][j];',
  '        }',
  '      }',
  '    }',
  '  }',
  '  return dist;',
  '};',
].join('\n');

const FLOYD_PRESETS: readonly InputPreset<WeightedGraphInput>[] = [
  {
    id: 'repo-diamond',
    label: 'Repo Diamond (4×4 Matrix)',
    description:
      'Exact 4-node graph from Problems/Floyd-Warshall.js computing all-pairs shortest distances.',
    data: REPO_DIAMOND_GRAPH_INPUT,
  },
  {
    id: 'directed-negative',
    label: 'Directed Asymmetric + Negative Edge',
    description:
      'Shows directional transitive shortcuts with weight -2 without forming negative cycles.',
    data: {
      adjacency: {
        A: { B: 3, D: 7 },
        B: { A: 8, C: 2 },
        C: { A: 5, D: 1 },
        D: { A: 2, B: -2 },
      },
      start: 'A',
      directed: true,
    },
  },
  {
    id: 'five-node-hub',
    label: '5-City Transit Hub (5×5)',
    description: 'Demonstrates cascading shortest paths unlocking through intermediate hub k.',
    data: {
      adjacency: {
        A: { B: 2, C: 9 },
        B: { A: 2, C: 3, D: 6 },
        C: { A: 9, B: 3, E: 1 },
        D: { B: 6, E: 2 },
        E: { C: 1, D: 2 },
      },
      start: 'A',
      directed: false,
    },
  },
  {
    id: 'disconnected',
    label: 'Disconnected Pairs (∞ Cells)',
    description: 'Unreachable pairs stay marked ∞ across every k pivot pass.',
    data: {
      adjacency: {
        A: { B: 4 },
        B: { A: 4 },
        C: { D: 3 },
        D: { C: 3 },
      },
      start: 'A',
      directed: false,
    },
  },
];

export function generateFloydWarshallSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<MatrixGridPayload>[] {
  const nodes = Object.keys(input.adjacency).slice(0, 7);
  const n = nodes.length;
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'matrix-grid', tables: [] },
        highlights: {},
        activeLines: [1],
        explanation: 'Empty graph.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const dist: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i === j) return 0;
      const u = nodes[i]!;
      const v = nodes[j]!;
      return input.adjacency[u]?.[v] ?? Infinity;
    })
  );

  let comparisons = 0;
  let updates = 0;
  let stepId = 0;

  const buildMatrixPayload = (
    cellStates: Record<string, SemanticVizState>,
    summary: Record<string, string | number>,
    arrows?: Record<string, 'diag' | 'up' | 'left'>
  ): MatrixGridPayload => {
    const cells: (string | number)[][] = dist.map((row) =>
      row.map((val) => (Number.isFinite(val) ? val : '∞'))
    );
    const table: MatrixTableItem = {
      id: 'dist-matrix',
      label: `All-Pairs Shortest Distance Matrix dist[i][j] (${n}×${n})`,
      rowHeaders: nodes,
      colHeaders: nodes,
      cells,
      cellStates,
      ...(arrows ? { arrows } : {}),
    };
    return {
      kind: 'matrix-grid',
      tables: [table],
      summary,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildMatrixPayload(
      Object.fromEntries(nodes.map((_, d) => [`${d},${d}`, 'sorted' as const])),
      { vertices: n, updates: 0, phase: 'init' }
    ),
    highlights: {},
    activeLines: [1, 2, 3, 4, 5],
    explanation: `Initialize ${n}×${n} distance matrix: diagonal = 0, direct edges = weights, absent edges = ∞.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let kIdx = 0; kIdx < n; kIdx++) {
    const kLabel = nodes[kIdx]!;
    const pivotStates: Record<string, SemanticVizState> = {
      [`${kIdx},${kIdx}`]: 'pivot',
    };
    for (let x = 0; x < n; x++) {
      if (x !== kIdx) {
        pivotStates[`${kIdx},${x}`] = 'pivot';
        pivotStates[`${x},${kIdx}`] = 'pivot';
      }
    }

    steps.push({
      id: stepId++,
      payload: buildMatrixPayload(pivotStates, {
        pivotK: kLabel,
        pass: `${kIdx + 1}/${n}`,
        updates,
      }),
      highlights: {},
      activeLines: [8],
      explanation: `Epoch k = "${kLabel}" (${kIdx + 1}/${n}): test whether routing through "${kLabel}" shortens any dist[i][j].`,
      metrics: createMetricSnapshot({ comparisons, swaps: updates, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: (kIdx + 1) / n },
    });

    for (let i = 0; i < n; i++) {
      const dik = dist[i]?.[kIdx] ?? Infinity;
      if (!Number.isFinite(dik)) continue;

      for (let j = 0; j < n; j++) {
        if (i === j || i === kIdx || j === kIdx) continue;
        const dkj = dist[kIdx]?.[j] ?? Infinity;
        if (!Number.isFinite(dkj)) continue;

        comparisons++;
        const currentDij = dist[i]?.[j] ?? Infinity;
        const viaK = dik + dkj;

        if (viaK < currentDij) {
          dist[i]![j] = viaK;
          updates++;

          const uLabel = nodes[i]!;
          const vLabel = nodes[j]!;
          const cellStates: Record<string, SemanticVizState> = {
            [`${i},${kIdx}`]: 'active',
            [`${kIdx},${j}`]: 'active',
            [`${i},${j}`]: 'found',
          };

          steps.push({
            id: stepId++,
            payload: buildMatrixPayload(cellStates, {
              pivotK: kLabel,
              pair: `${uLabel}→${vLabel}`,
              formula: `${dik} + ${dkj} = ${viaK} < ${Number.isFinite(currentDij) ? currentDij : '∞'}`,
              updates,
            }),
            highlights: cellStates,
            activeLines: [11, 12],
            explanation: `Relax dist[${uLabel}][${vLabel}] via "${kLabel}": ${dik} + ${dkj} = ${viaK} < ${Number.isFinite(currentDij) ? currentDij : '∞'}!`,
            metrics: createMetricSnapshot({ comparisons, swaps: updates, steps: stepId }),
            soundEvent: { type: 'found', valueNorm: Math.min(1, (kIdx + 1) / n) },
          });
        }
      }
    }

    // Check diagonal for negative-weight cycle
    for (let d = 0; d < n; d++) {
      if ((dist[d]?.[d] ?? 0) < 0) {
        steps.push({
          id: stepId++,
          payload: buildMatrixPayload(
            { [`${d},${d}`]: 'swap' },
            { alert: `Negative cycle through ${nodes[d]} (dist=${dist[d]?.[d]})` }
          ),
          highlights: { [`${d},${d}`]: 'swap' },
          activeLines: [11, 12],
          explanation: `Negative-weight cycle detected: dist[${nodes[d]}][${nodes[d]}] = ${dist[d]?.[d]} < 0!`,
          metrics: createMetricSnapshot({ comparisons, swaps: updates, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.15 },
        });
        return steps;
      }
    }
  }

  const finalStates: Record<string, SemanticVizState> = {};
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      finalStates[`${i},${j}`] =
        i === j ? 'sorted' : Number.isFinite(dist[i]?.[j]) ? 'active' : 'eliminated';
    }
  }

  steps.push({
    id: stepId++,
    payload: buildMatrixPayload(finalStates, {
      status: 'complete',
      totalRelaxations: updates,
      comparisons,
    }),
    highlights: finalStates,
    activeLines: [17],
    explanation: `Floyd-Warshall complete! Computed all ${n * n} all-pairs shortest paths in O(V³) with ${updates} matrix updates.`,
    metrics: createMetricSnapshot({ comparisons, swaps: updates, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const floydWarshallDefinition: AlgorithmDefinition<WeightedGraphInput, MatrixGridPayload> = {
  id: 'P05',
  slug: 'floyd-warshall',
  name: 'Floyd-Warshall All-Pairs SP',
  category: 'graphs',
  subcategory: 'Graph Shortest Paths & MST',
  source: 'repo',
  repoPath: 'Problems/Floyd-Warshall.js',
  stageType: 'matrix-grid',
  summary:
    'Computes shortest paths between every vertex pair by iterating intermediate pivot vertex k.',
  complexity: {
    timeBest: 'O(V³)',
    timeAverage: 'O(V³)',
    timeWorst: 'O(V³)',
    space: 'O(V²)',
  },
  code: FLOYD_WARSHALL_CODE,
  defaultInput: REPO_DIAMOND_GRAPH_INPUT,
  presets: FLOYD_PRESETS,
  parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, true),
  createRandomInput: () => createRandomWeightedGraphInput(false),
  generateSteps: generateFloydWarshallSteps,
};
