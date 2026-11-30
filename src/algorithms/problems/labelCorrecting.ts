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

const LABEL_CORRECTING_CODE = [
  'const labelCorrecting = (graph, start) => {',
  '  const distances = {}, inQueue = {}, queue = [];',
  '  for (const node in graph) { distances[node] = Infinity; inQueue[node] = false; }',
  '  distances[start] = 0; queue.push(start); inQueue[start] = true;',
  '',
  '  while (queue.length > 0) {',
  '    const u = queue.shift(); inQueue[u] = false;',
  '    for (const v in graph[u]) {',
  '      const weight = graph[u][v];',
  '      if (distances[u] + weight < distances[v]) {',
  '        distances[v] = distances[u] + weight;',
  '        if (!inQueue[v]) { queue.push(v); inQueue[v] = true; }',
  '      }',
  '    }',
  '  }',
  '  return distances;',
  '};',
].join('\n');

const LABEL_CORRECTING_PRESETS: readonly InputPreset<WeightedGraphInput>[] = [
  {
    id: 'repo-diamond',
    label: 'Repo Diamond Graph (A–D)',
    description:
      'Exact graph from Problems/Label-Correcting.js showing selective vertex re-queueing.',
    data: REPO_DIAMOND_GRAPH_INPUT,
  },
  {
    id: 'negative-requeue',
    label: 'Negative Edge Label Re-Correction',
    description:
      'Shorter negative path A→C→B (-3) re-queues B so downstream nodes correct to smaller distances.',
    data: {
      adjacency: {
        A: { B: 5, C: 4 },
        B: { D: 3 },
        C: { B: -4, D: 6 },
        D: { E: 2 },
        E: {},
      },
      start: 'A',
      directed: true,
    },
  },
  {
    id: 'six-node-mesh',
    label: '6-Vertex Routing Mesh',
    description:
      'Undirected weighted mesh showing inQueue deduplication avoiding redundant pushes.',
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
  {
    id: 'disconnected',
    label: 'Disconnected Island (∞)',
    description: 'Vertices X–Y never enter the queue and remain unreachable at ∞.',
    data: {
      adjacency: {
        A: { B: 1, C: 2 },
        B: { A: 1, C: 1 },
        C: { A: 2, B: 1 },
        X: { Y: 3 },
        Y: { X: 3 },
      },
      start: 'A',
      directed: false,
    },
  },
];

export function generateLabelCorrectingSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildWeightedGraphLayout(input, true);
  const nodeIds = layout.nodes.map((n) => n.id);
  const V = Math.max(1, nodeIds.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const distances: Record<string, number> = {};
  const inQueue: Record<string, boolean> = {};
  const relaxCount: Record<string, number> = {};
  for (const id of nodeIds) {
    distances[id] = Infinity;
    inQueue[id] = false;
    relaxCount[id] = 0;
  }

  const queue: string[] = [input.start];
  distances[input.start] = 0;
  inQueue[input.start] = true;
  relaxCount[input.start] = 1;

  const parentEdge = new Map<string, string>();
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const buildPayload = (
    nodeStates: Record<string, SemanticVizState>,
    edgeStates: Record<string, SemanticVizState>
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
      backingArray: nodeIds.map((id) => `${id}: inQ=${inQueue[id] ? 'T' : 'F'}`),
      auxiliaryQueueOrStack: [...queue],
      auxiliaryLabel: 'SPFA Queue (front → back)',
      distanceTable: decorated.distanceTable,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload({ [input.start]: 'found' }, {}),
    highlights: { [input.start]: 'found' },
    activeLines: [1, 2, 3, 4],
    explanation: `Initialize distances["${input.start}"] = 0, push "${input.start}" to queue, set inQueue["${input.start}"] = true.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (queue.length > 0) {
    const u = queue.shift();
    if (!u) break;

    inQueue[u] = false;
    const du = distances[u] ?? Infinity;

    steps.push({
      id: stepId++,
      payload: buildPayload({ [u]: 'pivot' }, {}),
      highlights: { [u]: 'pivot' },
      activeLines: [6, 7],
      explanation: `Dequeue "${u}" (d=${du}), clear inQueue["${u}"] = false, and inspect outgoing edges.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: 0.4 },
    });

    for (const [v, weight] of Object.entries(input.adjacency[u] ?? {})) {
      const edgeId = canonicalEdgeKey(u, v, input.directed);
      const dv = distances[v] ?? Infinity;
      const candidate = du + weight;
      comparisons++;

      if (candidate < dv) {
        distances[v] = candidate;
        parentEdge.set(v, edgeId);
        swaps++;
        const alreadyInQueue = inQueue[v] ?? false;

        if (!alreadyInQueue) {
          relaxCount[v] = (relaxCount[v] ?? 0) + 1;
          if ((relaxCount[v] ?? 0) > V) {
            steps.push({
              id: stepId++,
              payload: buildPayload({ [u]: 'swap', [v]: 'swap' }, { [edgeId]: 'swap' }),
              highlights: { [u]: 'swap', [v]: 'swap' },
              activeLines: [10, 11, 12],
              explanation: `Vertex "${v}" relaxed > ${V} times — negative cycle detected; aborting SPFA loop.`,
              metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
              soundEvent: { type: 'complete', valueNorm: 0.15 },
            });
            return steps;
          }
          queue.push(v);
          inQueue[v] = true;
        }

        steps.push({
          id: stepId++,
          payload: buildPayload({ [u]: 'pivot', [v]: 'found' }, { [edgeId]: 'found' }),
          highlights: { [u]: 'pivot', [v]: 'found' },
          activeLines: alreadyInQueue ? [10, 11] : [10, 11, 12],
          explanation: alreadyInQueue
            ? `Improved distances["${v}"] → ${candidate} (${u}→${v}, w=${weight}); "${v}" already in queue (skip duplicate push).`
            : `Improved distances["${v}"] → ${candidate} (${u}→${v}, w=${weight}); push "${v}" to queue (inQueue["${v}"] = true).`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: Math.min(1, swaps / Math.max(2, V)) },
        });
      } else {
        steps.push({
          id: stepId++,
          payload: buildPayload({ [u]: 'pivot', [v]: 'compare' }, { [edgeId]: 'compare' }),
          highlights: { [u]: 'pivot', [v]: 'compare' },
          activeLines: [10],
          explanation: `Edge ${u}→${v} (w=${weight}): ${du} + ${weight} = ${candidate} >= ${dv} — no change.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        });
      }
    }
  }

  const distSummary = Object.entries(distances)
    .map(([k, v]) => `${k}:${Number.isFinite(v) ? v : '∞'}`)
    .join(', ');

  steps.push({
    id: stepId++,
    payload: buildPayload({}, {}),
    highlights: {},
    activeLines: [16],
    explanation: `Queue empty! Final SPFA label-corrected distances from "${input.start}": { ${distSummary} }.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const labelCorrectingDefinition: AlgorithmDefinition<WeightedGraphInput, GraphTreePayload> =
  {
    id: 'P04',
    slug: 'label-correcting',
    name: 'Label-Correcting (SPFA)',
    category: 'graphs',
    subcategory: 'Graph Shortest Paths & MST',
    source: 'repo',
    repoPath: 'Problems/Label-Correcting.js',
    stageType: 'graph-tree',
    summary:
      'Re-queues only vertices whose shortest distance improved, pruning redundant edge relaxations.',
    complexity: {
      timeBest: 'O(E)',
      timeAverage: 'O(E)',
      timeWorst: 'O(V · E)',
      space: 'O(V)',
    },
    code: LABEL_CORRECTING_CODE,
    defaultInput: REPO_DIAMOND_GRAPH_INPUT,
    presets: LABEL_CORRECTING_PRESETS,
    parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, true),
    createRandomInput: () => createRandomWeightedGraphInput(false),
    generateSteps: generateLabelCorrectingSteps,
  };
