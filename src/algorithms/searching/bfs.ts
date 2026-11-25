import { createMetricSnapshot } from '@/algorithms/registry';
import {
  buildGraphLayout,
  buildVisitStatusTable,
  createRandomGraphSearchInput,
  decorateGraphEdges,
  decorateGraphNodes,
  GRAPH_SEARCH_PRESETS,
  parseGraphSearchCustomInput,
  REPO_DEFAULT_GRAPH_INPUT,
  type GraphSearchInput,
} from '@/algorithms/searching/graphSearchCommon';
import type {
  AlgorithmDefinition,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const BFS_CODE = [
  'const bfs = (graph, start) => {',
  '  const queue = [start];',
  '  const visited = new Set();',
  '',
  '  while (queue.length > 0) {',
  '    const node = queue.shift();',
  '',
  '    if (!visited.has(node)) {',
  '      visited.add(node);',
  '',
  '      for (const neighbor of graph[node]) {',
  '        if (!visited.has(neighbor)) {',
  '          queue.push(neighbor);',
  '        }',
  '      }',
  '    }',
  '  }',
  '};',
].join('\n');

export function generateBfsSteps(
  input: GraphSearchInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildGraphLayout(input);
  const totalNodes = Math.max(1, layout.nodes.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const queue: string[] = [input.start];
  const visitedOrder = new Map<string, number>();
  const levelMap = new Map<string, number>([[input.start, 0]]);
  const treeEdges = new Set<string>();
  let comparisons = 0;
  let stepId = 0;

  const makePayload = (
    nodeStates: Record<string, SemanticVizState>,
    edgeStates: Record<string, SemanticVizState>
  ): GraphTreePayload => ({
    kind: 'graph-tree',
    nodes: decorateGraphNodes(layout.nodes, visitedOrder, nodeStates, input.target),
    edges: decorateGraphEdges(
      layout.edges,
      Object.fromEntries([
        ...[...treeEdges].map((id) => [id, 'sorted' as const]),
        ...Object.entries(edgeStates),
      ])
    ),
    directed: input.directed,
    auxiliaryQueueOrStack: [...queue],
    auxiliaryLabel: 'FIFO Queue (front → back)',
    distanceTable: buildVisitStatusTable(layout.nodes, visitedOrder, (id) => {
      const lvl = levelMap.get(id);
      return lvl !== undefined ? `L${lvl}` : undefined;
    }),
  });

  steps.push({
    id: stepId++,
    payload: makePayload({ [input.start]: 'active' }, {}),
    highlights: { [input.start]: 'active' },
    activeLines: [1, 2, 3],
    explanation: `Initialize BFS at start vertex "${input.start}": enqueue ["${input.start}"] and create visited set.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) {
      break;
    }

    comparisons++;
    const alreadyVisited = visitedOrder.has(node);

    steps.push({
      id: stepId++,
      payload: makePayload({ [node]: alreadyVisited ? 'eliminated' : 'pivot' }, {}),
      highlights: { [node]: alreadyVisited ? 'eliminated' : 'pivot' },
      activeLines: [5, 6, 8],
      explanation: alreadyVisited
        ? `Dequeue "${node}" — already visited, so skip duplicate expansion.`
        : `Dequeue front vertex "${node}" (level ${levelMap.get(node) ?? 0}) for inspection.`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: {
        type: 'compare',
        valueNorm: Math.min(1, visitedOrder.size / totalNodes),
      },
    });

    if (alreadyVisited) {
      continue;
    }

    const visitIndex = visitedOrder.size + 1;
    visitedOrder.set(node, visitIndex);
    const isTarget = input.target !== undefined && node === input.target;

    steps.push({
      id: stepId++,
      payload: makePayload({ [node]: isTarget ? 'found' : 'active' }, {}),
      highlights: { [node]: isTarget ? 'found' : 'active' },
      activeLines: [9],
      explanation: isTarget
        ? `Visit #${visitIndex}: "${node}" matches target "${input.target}"!`
        : `Mark "${node}" as visited (#${visitIndex} in BFS wave-front order).`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: {
        type: isTarget ? 'found' : 'swap',
        valueNorm: Math.min(1, visitIndex / totalNodes),
      },
    });

    if (isTarget) {
      steps.push({
        id: stepId++,
        payload: makePayload({ [node]: 'found' }, {}),
        highlights: { [node]: 'found' },
        activeLines: [9],
        explanation: `Target "${input.target}" reached in ${visitIndex} visits via shortest unweighted edge count (level ${levelMap.get(node) ?? 0}).`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return steps;
    }

    const neighbors = input.adjacency[node] ?? [];
    for (const neighbor of neighbors) {
      const edgeId = `${node}->${neighbor}`;
      comparisons++;
      const nbVisited = visitedOrder.has(neighbor);

      if (!nbVisited) {
        queue.push(neighbor);
        treeEdges.add(edgeId);
        if (!levelMap.has(neighbor)) {
          levelMap.set(neighbor, (levelMap.get(node) ?? 0) + 1);
        }

        steps.push({
          id: stepId++,
          payload: makePayload({ [node]: 'active', [neighbor]: 'compare' }, { [edgeId]: 'active' }),
          highlights: { [node]: 'active', [neighbor]: 'compare' },
          activeLines: [11, 12, 13],
          explanation: `Explore edge ${node} → ${neighbor}: unvisited, enqueue "${neighbor}" to FIFO queue.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: {
            type: 'compare',
            valueNorm: Math.min(1, visitIndex / totalNodes),
          },
        });
      } else {
        steps.push({
          id: stepId++,
          payload: makePayload({ [node]: 'active' }, { [edgeId]: 'eliminated' }),
          highlights: { [node]: 'active' },
          activeLines: [11, 12],
          explanation: `Inspect edge ${node} → ${neighbor}: "${neighbor}" already visited, skip.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        });
      }
    }
  }

  const orderSummary = [...visitedOrder.keys()].join(' → ');
  steps.push({
    id: stepId++,
    payload: makePayload({}, {}),
    highlights: {},
    activeLines: [18],
    explanation: input.target
      ? `BFS queue empty; visited [${orderSummary}] without finding "${input.target}".`
      : `BFS complete! Visited all ${visitedOrder.size} reachable vertices: ${orderSummary}.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: input.target ? 0.2 : 1 },
  });

  return steps;
}

export const bfsDefinition: AlgorithmDefinition<GraphSearchInput, GraphTreePayload> = {
  id: 'G01',
  slug: 'breadth-first-search',
  name: 'Breadth-First Search (BFS)',
  category: 'searching',
  subcategory: 'Graph & Heuristic Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Breadth-First-Search.js',
  stageType: 'graph-tree',
  summary:
    'Explores graph vertices level-by-level in wave fronts using a FIFO queue and visited set.',
  complexity: {
    timeBest: 'O(V + E)',
    timeAverage: 'O(V + E)',
    timeWorst: 'O(V + E)',
    space: 'O(V)',
  },
  code: BFS_CODE,
  defaultInput: REPO_DEFAULT_GRAPH_INPUT,
  presets: GRAPH_SEARCH_PRESETS,
  parseCustomInput: parseGraphSearchCustomInput,
  createRandomInput: createRandomGraphSearchInput,
  generateSteps: generateBfsSteps,
};
