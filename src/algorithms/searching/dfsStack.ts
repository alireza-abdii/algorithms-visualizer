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

const DFS_STACK_CODE = [
  'const dfsIterative = (graph, start) => {',
  '  const stack = [start];',
  '  const visited = new Set();',
  '',
  '  while (stack.length > 0) {',
  '    const node = stack.pop();',
  '',
  '    if (!visited.has(node)) {',
  '      visited.add(node);',
  '',
  '      for (const neighbor of graph[node]) {',
  '        if (!visited.has(neighbor)) {',
  '          stack.push(neighbor);',
  '        }',
  '      }',
  '    }',
  '  }',
  '};',
].join('\n');

export function generateDfsStackSteps(
  input: GraphSearchInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildGraphLayout(input);
  const totalNodes = Math.max(1, layout.nodes.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const stack: string[] = [input.start];
  const visitedOrder = new Map<string, number>();
  const discoveredFrom = new Map<string, string>();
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
    auxiliaryQueueOrStack: [...stack],
    auxiliaryLabel: 'LIFO Stack (bottom → top)',
    distanceTable: buildVisitStatusTable(layout.nodes, visitedOrder),
  });

  steps.push({
    id: stepId++,
    payload: makePayload({ [input.start]: 'active' }, {}),
    highlights: { [input.start]: 'active' },
    activeLines: [1, 2, 3],
    explanation: `Initialize Iterative DFS at "${input.start}": push ["${input.start}"] onto the explicit LIFO stack.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (stack.length > 0) {
    const node = stack.pop();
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
        ? `Pop "${node}" from stack top — already visited earlier, so discard.`
        : `Pop top vertex "${node}" from LIFO stack (LIFO reverses neighbor push order).`,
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
    const parentEdge = discoveredFrom.get(node);
    if (parentEdge) {
      treeEdges.add(parentEdge);
    }

    const isTarget = input.target !== undefined && node === input.target;
    steps.push({
      id: stepId++,
      payload: makePayload({ [node]: isTarget ? 'found' : 'active' }, {}),
      highlights: { [node]: isTarget ? 'found' : 'active' },
      activeLines: [9],
      explanation: isTarget
        ? `Visit #${visitIndex}: "${node}" matches target "${input.target}"!`
        : `Mark "${node}" visited (#${visitIndex}).`,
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
        explanation: `Target "${input.target}" found after ${visitIndex} visits via LIFO stack traversal.`,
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
        stack.push(neighbor);
        discoveredFrom.set(neighbor, edgeId);

        steps.push({
          id: stepId++,
          payload: makePayload({ [node]: 'active', [neighbor]: 'compare' }, { [edgeId]: 'active' }),
          highlights: { [node]: 'active', [neighbor]: 'compare' },
          activeLines: [11, 12, 13],
          explanation: `Edge ${node} → ${neighbor}: unvisited, push "${neighbor}" onto top of stack.`,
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
          explanation: `Edge ${node} → ${neighbor}: "${neighbor}" already visited, do not push.`,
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
      ? `LIFO stack exhausted; visited [${orderSummary}] without finding "${input.target}".`
      : `Iterative Stack DFS complete! Visit order: ${orderSummary}.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: input.target ? 0.2 : 1 },
  });

  return steps;
}

export const dfsStackDefinition: AlgorithmDefinition<GraphSearchInput, GraphTreePayload> = {
  id: 'G03',
  slug: 'depth-first-search-stack',
  name: 'Depth-First Search (Iterative Stack)',
  category: 'searching',
  subcategory: 'Graph & Heuristic Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Depth-First-Search-Stack.js',
  stageType: 'graph-tree',
  summary:
    'Simulates depth-first graph traversal with an explicit LIFO stack and visited tracking.',
  complexity: {
    timeBest: 'O(V + E)',
    timeAverage: 'O(V + E)',
    timeWorst: 'O(V + E)',
    space: 'O(V)',
  },
  code: DFS_STACK_CODE,
  defaultInput: REPO_DEFAULT_GRAPH_INPUT,
  presets: GRAPH_SEARCH_PRESETS,
  parseCustomInput: parseGraphSearchCustomInput,
  createRandomInput: createRandomGraphSearchInput,
  generateSteps: generateDfsStackSteps,
};
