import { createMetricSnapshot } from '@/algorithms/registry';
import {
  buildWeightedGraphLayout,
  createRandomWeightedGraphInput,
  parseWeightedGraphCustomInput,
  REPO_DIAMOND_GRAPH_INPUT,
  type WeightedGraphInput,
} from '@/algorithms/problems/weightedGraphCommon';
import type {
  AlgorithmDefinition,
  GraphTreePayload,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const KRUSKAL_CODE = [
  'const kruskalMST = (edges, V) => {',
  '  edges.sort((a, b) => a[2] - b[2]);',
  '  const uf = new UnionFind(V), mst = [];',
  '',
  '  for (const [u, v, weight] of edges) {',
  '    if (uf.find(u) !== uf.find(v)) {',
  '      uf.union(u, v);',
  '      mst.push([u, v, weight]);',
  '      if (mst.length === V - 1) break;',
  '    }',
  '  }',
  '  return mst;',
  '};',
].join('\n');

const REPO_KRUSKAL_INPUT: WeightedGraphInput = {
  adjacency: {
    '0': { '1': 2, '3': 6 },
    '1': { '0': 2, '2': 3, '3': 8, '4': 5 },
    '2': { '1': 3, '4': 7 },
    '3': { '0': 6, '1': 8, '4': 9 },
    '4': { '1': 5, '2': 7, '3': 9 },
  },
  start: '0',
  directed: false,
};

const KRUSKAL_PRESETS: readonly InputPreset<WeightedGraphInput>[] = [
  {
    id: 'repo-mst-5',
    label: 'Repo 5-Vertex MST (Kruskal.js)',
    description: 'Exact 5-vertex graph from Problems/Kruskal.js with optimal MST cost 16.',
    data: REPO_KRUSKAL_INPUT,
  },
  {
    id: 'repo-diamond',
    label: '4-Vertex Diamond MST',
    description: 'Selects edges A-B(1), C-D(1), B-C(2) and rejects cyclic chords A-C(4), B-D(5).',
    data: REPO_DIAMOND_GRAPH_INPUT,
  },
  {
    id: 'equal-weights',
    label: 'Tie-Weight Cluster Mesh (6 Nodes)',
    description: 'Demonstrates cycle rejection across competing equal-weight cross edges.',
    data: {
      adjacency: {
        A: { B: 2, C: 2, D: 5 },
        B: { A: 2, C: 2, E: 3 },
        C: { A: 2, B: 2, D: 4, F: 6 },
        D: { A: 5, C: 4, E: 1, F: 3 },
        E: { B: 3, D: 1, F: 4 },
        F: { C: 6, D: 3, E: 4 },
      },
      start: 'A',
      directed: false,
    },
  },
  {
    id: 'six-node-mesh',
    label: '6-Vertex Routing Mesh',
    description: 'Minimum Spanning Tree across 6 nodes and 9 weighted undirected links.',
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

export function generateKruskalSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const undirectedInput: WeightedGraphInput = { ...input, directed: false };
  const layout = buildWeightedGraphLayout(undirectedInput, true);
  const nodeIds = layout.nodes.map((n) => n.id);
  const V = Math.max(1, nodeIds.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const sortedEdges = [...layout.edges]
    .map((e) => ({ id: e.id, u: e.from, v: e.to, weight: Number(e.weight ?? 1) }))
    .sort((a, b) => a.weight - b.weight);

  const parent: Record<string, string> = {};
  const rank: Record<string, number> = {};
  for (const id of nodeIds) {
    parent[id] = id;
    rank[id] = 0;
  }

  const find = (x: string): string => {
    let curr = x;
    while (parent[curr] !== curr) {
      curr = parent[curr] ?? curr;
    }
    return curr;
  };

  const acceptedEdges = new Set<string>();
  const rejectedEdges = new Set<string>();
  let totalWeight = 0;
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const makePayload = (
    edgeIdx: number,
    nodeOverrides: Record<string, SemanticVizState>,
    edgeOverrides: Record<string, SemanticVizState>
  ): GraphTreePayload => {
    const edgeStates: Record<string, SemanticVizState> = {};
    for (const id of acceptedEdges) edgeStates[id] = 'sorted';
    for (const id of rejectedEdges) edgeStates[id] = 'eliminated';
    Object.assign(edgeStates, edgeOverrides);

    const nodes = layout.nodes.map((n) => {
      const rep = find(n.id);
      return {
        ...n,
        badge: `s:${rep}`,
        state: nodeOverrides[n.id] ?? (acceptedEdges.size > 0 && rep !== n.id ? 'active' : 'default'),
      };
    });

    const edges = layout.edges.map((e) => ({
      ...e,
      state: edgeStates[e.id] ?? 'default',
    }));

    const distTable: Record<string, string | number> = {
      MST_Cost: totalWeight,
      Edges: `${acceptedEdges.size}/${Math.max(0, V - 1)}`,
    };
    for (const id of nodeIds) {
      distTable[id] = `set(${find(id)})`;
    }

    const remainingLabels = sortedEdges
      .slice(edgeIdx)
      .map((e) => `${e.u}-${e.v}(${e.weight})`);

    return {
      kind: 'graph-tree',
      nodes,
      edges,
      directed: false,
      weighted: true,
      auxiliaryQueueOrStack: remainingLabels,
      auxiliaryLabel: 'Remaining Sorted Edges (ascending weight)',
      distanceTable: distTable,
    };
  };

  steps.push({
    id: stepId++,
    payload: makePayload(0, {}, {}),
    highlights: {},
    activeLines: [1, 2, 3],
    explanation: `Sort all ${sortedEdges.length} edges ascending by weight and initialize ${V} singleton Union-Find sets.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < sortedEdges.length; i++) {
    const edge = sortedEdges[i]!;
    const ru = find(edge.u);
    const rv = find(edge.v);
    comparisons++;

    if (ru !== rv) {
      // Union by rank
      const rankU = rank[ru] ?? 0;
      const rankV = rank[rv] ?? 0;
      if (rankU > rankV) {
        parent[rv] = ru;
      } else if (rankU < rankV) {
        parent[ru] = rv;
      } else {
        parent[rv] = ru;
        rank[ru] = rankU + 1;
      }
      acceptedEdges.add(edge.id);
      totalWeight += edge.weight;
      swaps++;

      steps.push({
        id: stepId++,
        payload: makePayload(
          i + 1,
          { [edge.u]: 'found', [edge.v]: 'found' },
          { [edge.id]: 'found' }
        ),
        highlights: { [edge.u]: 'found', [edge.v]: 'found', [edge.id]: 'found' },
        activeLines: [5, 6, 7, 8],
        explanation: `Edge ${edge.u}–${edge.v} (w=${edge.weight}): find(${edge.u})=${ru} !== find(${edge.v})=${rv} — ACCEPT into MST (total cost = ${totalWeight}).`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: acceptedEdges.size / Math.max(1, V - 1) },
      });

      if (acceptedEdges.size === V - 1) {
        steps.push({
          id: stepId++,
          payload: makePayload(sortedEdges.length, {}, {}),
          highlights: {},
          activeLines: [9, 12],
          explanation: `Collected all ${V - 1} tree edges! Kruskal MST complete with minimum total weight = ${totalWeight}.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 1 },
        });
        return steps;
      }
    } else {
      rejectedEdges.add(edge.id);
      steps.push({
        id: stepId++,
        payload: makePayload(
          i + 1,
          { [edge.u]: 'swap', [edge.v]: 'swap' },
          { [edge.id]: 'swap' }
        ),
        highlights: { [edge.u]: 'swap', [edge.v]: 'swap', [edge.id]: 'swap' },
        activeLines: [5, 6],
        explanation: `Edge ${edge.u}–${edge.v} (w=${edge.weight}): both vertices belong to set(${ru}) — REJECT to prevent cycle!`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: 0.3 },
      });
    }
  }

  steps.push({
    id: stepId++,
    payload: makePayload(sortedEdges.length, {}, {}),
    highlights: {},
    activeLines: [12],
    explanation: `All edges checked! Kruskal Spanning Forest total weight = ${totalWeight}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const kruskalDefinition: AlgorithmDefinition<WeightedGraphInput, GraphTreePayload> = {
  id: 'P06',
  slug: 'kruskal-mst',
  name: "Kruskal's MST",
  category: 'problems',
  subcategory: 'Graph Shortest Paths & MST',
  source: 'repo',
  repoPath: 'Problems/Kruskal.js',
  stageType: 'graph-tree',
  summary:
    'Sorts edges by weight and adds non-cycling edges to the Minimum Spanning Tree using Union-Find.',
  complexity: {
    timeBest: 'O(E log E)',
    timeAverage: 'O(E log E)',
    timeWorst: 'O(E log E)',
    space: 'O(V)',
  },
  code: KRUSKAL_CODE,
  defaultInput: REPO_KRUSKAL_INPUT,
  presets: KRUSKAL_PRESETS,
  parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, false),
  createRandomInput: () => createRandomWeightedGraphInput(false),
  generateSteps: generateKruskalSteps,
};
