import {
  buildWeightedGraphLayout,
  canonicalEdgeKey,
  createRandomWeightedGraphInput,
  decorateWeightedGraph,
  parseWeightedGraphCustomInput,
  REPO_DIAMOND_GRAPH_INPUT,
  type WeightedGraphInput,
} from '@/algorithms/problems/weightedGraphCommon';
import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphTreePayload,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const BELLMAN_FORD_CODE = [
  'const bellmanFord = (graph, start) => {',
  '  const distances = {}, edges = [];',
  '  for (const node in graph) distances[node] = Infinity;',
  '  distances[start] = 0;',
  '  for (const u in graph) for (const v in graph[u]) edges.push([u, v, graph[u][v]]);',
  '',
  '  const V = Object.keys(graph).length;',
  '  for (let i = 0; i < V - 1; i++) {',
  '    for (const [u, v, weight] of edges) {',
  '      if (distances[u] + weight < distances[v]) distances[v] = distances[u] + weight;',
  '    }',
  '  }',
  '  for (const [u, v, weight] of edges) {',
  '    if (distances[u] + weight < distances[v]) {',
  '      throw new Error("Graph contains a negative-weight cycle");',
  '    }',
  '  }',
  '  return distances;',
  '};',
].join('\n');

const BELLMAN_FORD_PRESETS: readonly InputPreset<WeightedGraphInput>[] = [
  {
    id: 'repo-diamond',
    label: 'Repo Diamond Graph (A–D)',
    description: 'Exact 4-node graph from Problems/Bellman-Ford.js.',
    data: REPO_DIAMOND_GRAPH_INPUT,
  },
  {
    id: 'negative-edges-valid',
    label: 'Negative Edges (No Cycle)',
    description:
      'Directed DAG with negative edge C→B (-3); Dijkstra fails here, Bellman-Ford finds optimal path.',
    data: {
      adjacency: {
        A: { B: 4, C: 5 },
        B: { D: 7 },
        C: { B: -3, D: 6 },
        D: { E: 2 },
        E: {},
      },
      start: 'A',
      directed: true,
    },
  },
  {
    id: 'negative-cycle',
    label: 'Negative-Weight Cycle Trap',
    description: 'Cycle B→C→D→B sums to -3; V-th validation pass catches and flags the cycle.',
    data: {
      adjacency: {
        A: { B: 2 },
        B: { C: 3 },
        C: { D: -7 },
        D: { B: 1, E: 4 },
        E: {},
      },
      start: 'A',
      directed: true,
    },
  },
  {
    id: 'six-node-mesh',
    label: '6-Vertex Routing Mesh',
    description: 'Undirected 6-node weighted mesh across V - 1 = 5 relaxation epochs.',
    data: {
      adjacency: {
        A: { B: 4, C: 2 },
        B: { A: 4, C: 1, D: 5 },
        C: { A: 2, B: 1, D: 8, E: 10 },
        D: { B: 5, C: 8, E: 2, F: 6 },
        E: { C: 10, D: 2, F: 3 },
        F: { D: 6, E: 3 },
      },
      start: 'A',
      directed: false,
    },
  },
];

export function generateBellmanFordSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildWeightedGraphLayout(input, true);
  const nodeIds = layout.nodes.map((n) => n.id);
  const V = Math.max(1, nodeIds.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const distances: Record<string, number> = {};
  for (const id of nodeIds) {
    distances[id] = Infinity;
  }
  distances[input.start] = 0;

  const edges: [string, string, number][] = [];
  for (const u of nodeIds) {
    for (const [v, weight] of Object.entries(input.adjacency[u] ?? {})) {
      edges.push([u, v, weight]);
    }
  }

  const parentEdge = new Map<string, string>();
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const buildPayload = (
    nodeStates: Record<string, SemanticVizState>,
    edgeStates: Record<string, SemanticVizState>,
    epochItems: readonly string[],
    epochLabel: string
  ): GraphTreePayload => {
    const activeTree: Record<string, SemanticVizState> = {};
    for (const edgeId of parentEdge.values()) {
      activeTree[edgeId] = 'sorted';
    }
    Object.assign(activeTree, edgeStates);

    const decorated = decorateWeightedGraph(layout, distances, nodeStates, activeTree);
    return {
      kind: 'graph-tree',
      nodes: decorated.nodes,
      edges: decorated.edges,
      directed: input.directed,
      weighted: true,
      auxiliaryQueueOrStack: epochItems,
      auxiliaryLabel: epochLabel,
      distanceTable: decorated.distanceTable,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload(
      { [input.start]: 'found' },
      {},
      edges.map(([u, v, w]) => `${u}→${v}(${w})`),
      `Edge List (${edges.length} directed relax checks per pass)`
    ),
    highlights: { [input.start]: 'found' },
    activeLines: [1, 2, 3, 4, 5],
    explanation: `Initialize distances["${input.start}"] = 0, others = ∞. Run ${V - 1} full relaxation passes over ${edges.length} edges.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let pass = 1; pass <= V - 1; pass++) {
    let passUpdated = false;
    const passLog: string[] = [];

    for (const [u, v, weight] of edges) {
      const du = distances[u] ?? Infinity;
      const dv = distances[v] ?? Infinity;
      const edgeId = canonicalEdgeKey(u, v, input.directed);
      comparisons++;

      if (!Number.isFinite(du)) {
        continue;
      }

      const candidate = du + weight;
      if (candidate < dv) {
        distances[v] = candidate;
        parentEdge.set(v, edgeId);
        swaps++;
        passUpdated = true;
        passLog.push(`${u}→${v}:${candidate}`);

        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [u]: 'pivot', [v]: 'found' },
            { [edgeId]: 'found' },
            passLog,
            `Pass ${pass}/${V - 1} Relaxations`
          ),
          highlights: { [u]: 'pivot', [v]: 'found' },
          activeLines: [8, 9, 10],
          explanation: `Pass ${pass}/${V - 1}: relax ${u}→${v} (w=${weight}): ${du} + ${weight} = ${candidate} < ${Number.isFinite(dv) ? dv : '∞'} → distances["${v}"] = ${candidate}.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: pass / Math.max(1, V) },
        });
      } else {
        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [u]: 'active', [v]: 'compare' },
            { [edgeId]: 'compare' },
            passLog.length > 0 ? passLog : [`pass ${pass}: checked ${u}→${v}`],
            `Pass ${pass}/${V - 1} Relaxations`
          ),
          highlights: { [u]: 'active', [v]: 'compare' },
          activeLines: [9, 10],
          explanation: `Pass ${pass}/${V - 1}: edge ${u}→${v} (w=${weight}): ${du} + ${weight} = ${candidate} >= ${dv} — no improvement.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: pass / Math.max(1, V) },
        });
      }
    }

    if (!passUpdated) {
      steps.push({
        id: stepId++,
        payload: buildPayload(
          {},
          {},
          [`Pass ${pass}: converged (0 updates)`],
          `Pass ${pass}/${V - 1} Summary`
        ),
        highlights: {},
        activeLines: [8],
        explanation: `Pass ${pass} produced zero distance updates — shortest paths have already converged!`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      });
      break;
    }
  }

  // V-th Negative-Weight Cycle Check
  for (const [u, v, weight] of edges) {
    const du = distances[u] ?? Infinity;
    const dv = distances[v] ?? Infinity;
    const edgeId = canonicalEdgeKey(u, v, input.directed);
    comparisons++;

    if (Number.isFinite(du) && du + weight < dv) {
      steps.push({
        id: stepId++,
        payload: buildPayload(
          { [u]: 'swap', [v]: 'swap' },
          { [edgeId]: 'swap' },
          [`CYCLE: ${u}→${v} (${du}+${weight}=${du + weight} < ${dv})`],
          `Negative-Weight Cycle Check (Pass ${V})`
        ),
        highlights: { [u]: 'swap', [v]: 'swap' },
        activeLines: [13, 14, 15],
        explanation: `Pass ${V} alert! Edge ${u}→${v} still relaxes (${du} + ${weight} < ${dv}) — graph contains a negative-weight cycle!`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 0.15 },
      });
      return steps;
    }
  }

  const distSummary = Object.entries(distances)
    .map(([k, v]) => `${k}:${Number.isFinite(v) ? v : '∞'}`)
    .join(', ');

  steps.push({
    id: stepId++,
    payload: buildPayload({}, {}, ['No negative cycles detected'], `Pass ${V} Validation`),
    highlights: {},
    activeLines: [18],
    explanation: `Negative-cycle check passed! Final Bellman-Ford distances from "${input.start}": { ${distSummary} }.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const bellmanFordDefinition: AlgorithmDefinition<WeightedGraphInput, GraphTreePayload> = {
  id: 'P03',
  slug: 'bellman-ford',
  name: 'Bellman-Ford Shortest Path',
  category: 'graphs',
  subcategory: 'Graph Shortest Paths & MST',
  source: 'repo',
  repoPath: 'Problems/Bellman-Ford.js',
  stageType: 'graph-tree',
  summary:
    'Runs V - 1 full edge-relaxation passes supporting negative weights plus a V-th negative-cycle check.',
  complexity: {
    timeBest: 'O(V · E)',
    timeAverage: 'O(V · E)',
    timeWorst: 'O(V · E)',
    space: 'O(V)',
  },
  code: BELLMAN_FORD_CODE,
  defaultInput: REPO_DIAMOND_GRAPH_INPUT,
  presets: BELLMAN_FORD_PRESETS,
  parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, true),
  createRandomInput: () => createRandomWeightedGraphInput(true),
  generateSteps: generateBellmanFordSteps,
};
