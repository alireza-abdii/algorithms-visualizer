import {
  buildWeightedGraphLayout,
  canonicalEdgeKey,
  createRandomWeightedGraphInput,
  decorateWeightedGraph,
  parseWeightedGraphCustomInput,
  REPO_DIAMOND_GRAPH_INPUT,
  SHORTEST_PATH_PRESETS,
  type WeightedGraphInput,
} from '@/algorithms/problems/weightedGraphCommon';
import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const BFS_SHORTEST_PATH_CODE = [
  'const bfsShortestPath = (graph, start) => {',
  '  const distances = {};',
  '  const queue = [start];',
  '  distances[start] = 0;',
  '',
  '  while (queue.length > 0) {',
  '    const current = queue.shift();',
  '    for (const neighbor in graph[current]) {',
  '      if (!(neighbor in distances)) {',
  '        distances[neighbor] = distances[current] + 1;',
  '        queue.push(neighbor);',
  '      }',
  '    }',
  '  }',
  '  return distances;',
  '};',
].join('\n');

export function generateBfsShortestPathSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildWeightedGraphLayout(input, false);
  const totalNodes = Math.max(1, layout.nodes.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const distances: Record<string, number> = { [input.start]: 0 };
  const queue: string[] = [input.start];
  const settled = new Set<string>();
  const treeEdges = new Set<string>();
  let comparisons = 0;
  let stepId = 0;

  const buildPayload = (
    nodeStates: Record<string, SemanticVizState>,
    edgeStates: Record<string, SemanticVizState>
  ): GraphTreePayload => {
    const mergedEdges: Record<string, SemanticVizState> = {};
    for (const eId of treeEdges) mergedEdges[eId] = 'sorted';
    Object.assign(mergedEdges, edgeStates);

    const decorated = decorateWeightedGraph(layout, distances, nodeStates, mergedEdges, settled);
    return {
      kind: 'graph-tree',
      nodes: decorated.nodes,
      edges: decorated.edges,
      directed: input.directed,
      auxiliaryQueueOrStack: [...queue],
      auxiliaryLabel: 'BFS Wave-Front Queue (front → back)',
      distanceTable: decorated.distanceTable,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload({ [input.start]: 'found' }, {}),
    highlights: { [input.start]: 'found' },
    activeLines: [1, 2, 3, 4],
    explanation: `Initialize source "${input.start}" with hop distance 0 and enqueue ["${input.start}"].`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;

    const currentDist = distances[current] ?? 0;
    settled.add(current);

    steps.push({
      id: stepId++,
      payload: buildPayload({ [current]: 'pivot' }, {}),
      highlights: { [current]: 'pivot' },
      activeLines: [6, 7],
      explanation: `Dequeue "${current}" (hop distance = ${currentDist}) to inspect adjacent edges.`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: settled.size / totalNodes },
    });

    const neighbors = Object.keys(input.adjacency[current] ?? {});
    for (const neighbor of neighbors) {
      const edgeId = canonicalEdgeKey(current, neighbor, input.directed);
      comparisons++;

      if (!(neighbor in distances)) {
        distances[neighbor] = currentDist + 1;
        queue.push(neighbor);
        treeEdges.add(edgeId);

        steps.push({
          id: stepId++,
          payload: buildPayload({ [current]: 'pivot', [neighbor]: 'found' }, { [edgeId]: 'found' }),
          highlights: { [current]: 'pivot', [neighbor]: 'found' },
          activeLines: [8, 9, 10, 11],
          explanation: `First time seeing "${neighbor}": set distances["${neighbor}"] = ${currentDist} + 1 = ${currentDist + 1} and enqueue.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: {
            type: 'found',
            valueNorm: Object.keys(distances).length / totalNodes,
          },
        });
      } else {
        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [current]: 'pivot' },
            treeEdges.has(edgeId) ? {} : { [edgeId]: 'eliminated' }
          ),
          highlights: { [current]: 'pivot' },
          activeLines: [8, 9],
          explanation: `Inspect neighbor "${neighbor}": already reached in <= ${distances[neighbor]} hop(s) — skip.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        });
      }
    }
  }

  const distSummary = Object.entries(distances)
    .map(([k, v]) => `${k}:${v}`)
    .join(', ');

  steps.push({
    id: stepId++,
    payload: buildPayload({}, {}),
    highlights: {},
    activeLines: [15],
    explanation: `BFS shortest hop distances complete from "${input.start}": { ${distSummary} }.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const bfsShortestPathDefinition: AlgorithmDefinition<WeightedGraphInput, GraphTreePayload> =
  {
    id: 'P01',
    slug: 'bfs-shortest-path',
    name: 'BFS Unweighted Shortest Path',
    category: 'graphs',
    subcategory: 'Graph Shortest Paths & MST',
    source: 'repo',
    repoPath: 'Problems/BFS-Shortest-Path.js',
    stageType: 'graph-tree',
    summary:
      'Computes minimum edge-hop distances from a source node in an unweighted graph via BFS levels.',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
    },
    code: BFS_SHORTEST_PATH_CODE,
    defaultInput: REPO_DIAMOND_GRAPH_INPUT,
    presets: SHORTEST_PATH_PRESETS,
    parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, false),
    createRandomInput: () => createRandomWeightedGraphInput(false),
    generateSteps: generateBfsShortestPathSteps,
  };
