import { createMetricSnapshot } from '@/algorithms/registry';
import {
  buildWeightedGraphLayout,
  canonicalEdgeKey,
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

const PRIM_CODE = [
  'const primMST = (graph, start) => {',
  '  const key = {}, parent = {}, inMST = {};',
  '  for (const v in graph) { key[v] = Infinity; parent[v] = null; inMST[v] = false; }',
  '  key[start] = 0;',
  '',
  '  for (let count = 0; count < V; count++) {',
  '    const u = pickMinKeyOutsideMST(key, inMST);',
  '    if (u === null) break;',
  '    inMST[u] = true;',
  '',
  '    for (const v in graph[u]) {',
  '      if (!inMST[v] && graph[u][v] < key[v]) {',
  '        key[v] = graph[u][v];',
  '        parent[v] = u;',
  '      }',
  '    }',
  '  }',
  '  return parent;',
  '};',
].join('\n');

const REPO_PRIM_INPUT: WeightedGraphInput = {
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

const PRIM_PRESETS: readonly InputPreset<WeightedGraphInput>[] = [
  {
    id: 'repo-mst-5',
    label: 'Repo 5-Vertex MST (Prim.js)',
    description: 'Exact 5-vertex adjacency graph from Problems/Prim.js (total MST cost = 16).',
    data: REPO_PRIM_INPUT,
  },
  {
    id: 'repo-diamond',
    label: '4-Vertex Diamond MST',
    description: 'Expands cut starting from A across B(1) → C(2) → D(1).',
    data: REPO_DIAMOND_GRAPH_INPUT,
  },
  {
    id: 'tie-cluster',
    label: 'Cut Frontier Tie-Break (6 Nodes)',
    description: 'Illustrates key[] relaxation across multiple equal-cost cut edges.',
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
    description: 'Minimum Spanning Tree cut growth over 6 connected vertices.',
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

export function generatePrimSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const undirectedInput: WeightedGraphInput = { ...input, directed: false };
  const layout = buildWeightedGraphLayout(undirectedInput, true);
  const nodeIds = layout.nodes.map((n) => n.id);
  const V = Math.max(1, nodeIds.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const key: Record<string, number> = {};
  const parent: Record<string, string | null> = {};
  const inMST: Record<string, boolean> = {};

  for (const id of nodeIds) {
    key[id] = Infinity;
    parent[id] = null;
    inMST[id] = false;
  }
  key[input.start] = 0;

  const mstEdges = new Set<string>();
  const mstOrder: string[] = [];
  let totalWeight = 0;
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const makePayload = (
    nodeOverrides: Record<string, SemanticVizState>,
    edgeOverrides: Record<string, SemanticVizState>
  ): GraphTreePayload => {
    const edgeStates: Record<string, SemanticVizState> = {};
    for (const id of mstEdges) edgeStates[id] = 'sorted';
    Object.assign(edgeStates, edgeOverrides);

    const nodes = layout.nodes.map((n) => {
      const kVal = key[n.id] ?? Infinity;
      const baseState: SemanticVizState = inMST[n.id]
        ? 'sorted'
        : Number.isFinite(kVal)
          ? 'active'
          : 'default';
      return {
        ...n,
        badge: `k:${Number.isFinite(kVal) ? kVal : '∞'}`,
        state: nodeOverrides[n.id] ?? baseState,
      };
    });

    const edges = layout.edges.map((e) => ({
      ...e,
      state: edgeStates[e.id] ?? 'default',
    }));

    const distTable: Record<string, string | number> = { MST_Cost: totalWeight };
    for (const id of nodeIds) {
      const kVal = key[id] ?? Infinity;
      const pVal = parent[id];
      distTable[id] = Number.isFinite(kVal)
        ? `${kVal}${pVal ? `←${pVal}` : ''}`
        : '∞';
    }

    return {
      kind: 'graph-tree',
      nodes,
      edges,
      directed: false,
      weighted: true,
      backingArray: nodeIds.map((id) => `${id}: ${inMST[id] ? 'IN' : 'out'}(k=${Number.isFinite(key[id]) ? key[id] : '∞'})`),
      auxiliaryQueueOrStack: [...mstOrder],
      auxiliaryLabel: 'Settled MST Cut Vertices (inMST)',
      distanceTable: distTable,
    };
  };

  steps.push({
    id: stepId++,
    payload: makePayload({ [input.start]: 'found' }, {}),
    highlights: { [input.start]: 'found' },
    activeLines: [1, 2, 3, 4],
    explanation: `Initialize key[*] = ∞, inMST[*] = false, and set start vertex key["${input.start}"] = 0.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let count = 0; count < V; count++) {
    let u: string | null = null;
    let minKey = Infinity;
    for (const id of nodeIds) {
      comparisons++;
      if (!inMST[id] && (key[id] ?? Infinity) < minKey) {
        minKey = key[id] ?? Infinity;
        u = id;
      }
    }

    if (u === null) break;

    inMST[u] = true;
    mstOrder.push(u);
    const parentU = parent[u];
    const addedEdgeId = parentU ? canonicalEdgeKey(parentU, u, false) : undefined;
    if (addedEdgeId) {
      mstEdges.add(addedEdgeId);
      totalWeight += minKey;
      swaps++;
    }

    steps.push({
      id: stepId++,
      payload: makePayload(
        { [u]: 'found' },
        addedEdgeId ? { [addedEdgeId]: 'found' } : {}
      ),
      highlights: { [u]: 'found' },
      activeLines: [7, 9],
      explanation: addedEdgeId
        ? `Pick minimum cut vertex "${u}" (key = ${minKey}) via edge ${parentU}–${u}; add to MST (total = ${totalWeight}).`
        : `Select root vertex "${u}" (key = 0) into MST set.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: { type: 'found', valueNorm: mstOrder.length / V },
    });

    for (const [v, weight] of Object.entries(input.adjacency[u] ?? {})) {
      const edgeId = canonicalEdgeKey(u, v, false);
      comparisons++;

      if (inMST[v]) {
        continue;
      }

      const oldKey = key[v] ?? Infinity;
      if (weight < oldKey) {
        key[v] = weight;
        parent[v] = u;

        steps.push({
          id: stepId++,
          payload: makePayload(
            { [u]: 'pivot', [v]: 'active' },
            { [edgeId]: 'active' }
          ),
          highlights: { [u]: 'pivot', [v]: 'active' },
          activeLines: [12, 13, 14],
          explanation: `Cut edge ${u}–${v} (w=${weight}) < key["${v}"] (${Number.isFinite(oldKey) ? oldKey : '∞'}) → update key["${v}"] = ${weight}, parent["${v}"] = "${u}".`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: mstOrder.length / V },
        });
      } else {
        steps.push({
          id: stepId++,
          payload: makePayload(
            { [u]: 'pivot', [v]: 'compare' },
            { [edgeId]: 'compare' }
          ),
          highlights: { [u]: 'pivot', [v]: 'compare' },
          activeLines: [12],
          explanation: `Cut edge ${u}–${v} (w=${weight}) >= existing key["${v}"] (${oldKey}) — keep current lighter candidate.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        });
      }
    }
  }

  steps.push({
    id: stepId++,
    payload: makePayload({}, {}),
    highlights: {},
    activeLines: [18],
    explanation: `Prim's MST complete! Grown tree spans ${mstOrder.length} vertices with total weight = ${totalWeight}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const primDefinition: AlgorithmDefinition<WeightedGraphInput, GraphTreePayload> = {
  id: 'P07',
  slug: 'prim-mst',
  name: "Prim's MST",
  category: 'problems',
  subcategory: 'Graph Shortest Paths & MST',
  source: 'repo',
  repoPath: 'Problems/Prim.js',
  stageType: 'graph-tree',
  summary:
    'Grows a single Minimum Spanning Tree outward by picking the minimum-weight cut edge per step.',
  complexity: {
    timeBest: 'O(V²)',
    timeAverage: 'O(V²)',
    timeWorst: 'O(V²)',
    space: 'O(V)',
  },
  code: PRIM_CODE,
  defaultInput: REPO_PRIM_INPUT,
  presets: PRIM_PRESETS,
  parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, false),
  createRandomInput: () => createRandomWeightedGraphInput(false),
  generateSteps: generatePrimSteps,
};
