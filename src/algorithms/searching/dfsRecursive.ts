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

const DFS_RECURSIVE_CODE = [
  'const dfsRecursive = (graph, start, visited = new Set()) => {',
  '  visited.add(start);',
  '',
  '  for (const neighbor of graph[start]) {',
  '    if (!visited.has(neighbor)) {',
  '      dfsRecursive(graph, neighbor, visited);',
  '    }',
  '  }',
  '};',
].join('\n');

export function generateDfsRecursiveSteps(
  input: GraphSearchInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildGraphLayout(input);
  const totalNodes = Math.max(1, layout.nodes.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const visitedOrder = new Map<string, number>();
  const callStack: string[] = [];
  const treeEdges = new Set<string>();
  let comparisons = 0;
  let stepId = 0;
  let targetFound = false;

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
    auxiliaryQueueOrStack: [...callStack],
    auxiliaryLabel: 'Recursion Call Stack (bottom → top)',
    distanceTable: buildVisitStatusTable(layout.nodes, visitedOrder),
  });

  function dfs(node: string, depth: number): void {
    if (targetFound) {
      return;
    }

    callStack.push(`dfs("${node}")`);
    const visitIndex = visitedOrder.size + 1;
    visitedOrder.set(node, visitIndex);
    const isTarget = input.target !== undefined && node === input.target;

    steps.push({
      id: stepId++,
      payload: makePayload({ [node]: isTarget ? 'found' : 'active' }, {}),
      highlights: { [node]: isTarget ? 'found' : 'active' },
      activeLines: [1, 2],
      explanation: isTarget
        ? `Depth ${depth}: enter dfs("${node}") — visit #${visitIndex} matches target "${input.target}"!`
        : `Depth ${depth}: enter dfs("${node}"), mark visited (#${visitIndex}).`,
      metrics: createMetricSnapshot({
        comparisons,
        recursionDepth: depth,
        steps: stepId,
      }),
      soundEvent: {
        type: isTarget ? 'found' : 'swap',
        valueNorm: Math.min(1, visitIndex / totalNodes),
      },
    });

    if (isTarget) {
      targetFound = true;
      steps.push({
        id: stepId++,
        payload: makePayload({ [node]: 'found' }, {}),
        highlights: { [node]: 'found' },
        activeLines: [2],
        explanation: `Found target "${input.target}" at call depth ${depth} (visit #${visitIndex}).`,
        metrics: createMetricSnapshot({
          comparisons,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      callStack.pop();
      return;
    }

    const neighbors = input.adjacency[node] ?? [];
    for (const neighbor of neighbors) {
      if (targetFound) {
        break;
      }

      const edgeId = `${node}->${neighbor}`;
      comparisons++;
      const isVisited = visitedOrder.has(neighbor);

      if (!isVisited) {
        treeEdges.add(edgeId);
        steps.push({
          id: stepId++,
          payload: makePayload({ [node]: 'active', [neighbor]: 'compare' }, { [edgeId]: 'active' }),
          highlights: { [node]: 'active', [neighbor]: 'compare' },
          activeLines: [4, 5, 6],
          explanation: `From "${node}", neighbor "${neighbor}" is unvisited — recurse into dfs("${neighbor}").`,
          metrics: createMetricSnapshot({
            comparisons,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: {
            type: 'compare',
            valueNorm: Math.min(1, visitIndex / totalNodes),
          },
        });

        dfs(neighbor, depth + 1);
      } else {
        steps.push({
          id: stepId++,
          payload: makePayload({ [node]: 'active' }, { [edgeId]: 'eliminated' }),
          highlights: { [node]: 'active' },
          activeLines: [4, 5],
          explanation: `From "${node}", neighbor "${neighbor}" is already visited — skip edge ${edgeId}.`,
          metrics: createMetricSnapshot({
            comparisons,
            recursionDepth: depth,
            steps: stepId,
          }),
        });
      }
    }

    callStack.pop();
    if (!targetFound) {
      steps.push({
        id: stepId++,
        payload: makePayload({ [node]: 'sorted' }, {}),
        highlights: { [node]: 'sorted' },
        activeLines: [9],
        explanation: `Finish all neighbors of "${node}" — unwind dfs("${node}") from call stack.`,
        metrics: createMetricSnapshot({
          comparisons,
          recursionDepth: Math.max(0, callStack.length),
          steps: stepId,
        }),
      });
    }
  }

  dfs(input.start, 1);

  if (!targetFound) {
    const orderSummary = [...visitedOrder.keys()].join(' → ');
    steps.push({
      id: stepId++,
      payload: makePayload({}, {}),
      highlights: {},
      activeLines: [9],
      explanation: input.target
        ? `Recursive DFS finished; visited [${orderSummary}] without finding "${input.target}".`
        : `Recursive DFS complete! Pre-order traversal: ${orderSummary}.`,
      metrics: createMetricSnapshot({
        comparisons,
        recursionDepth: 0,
        steps: stepId,
      }),
      soundEvent: { type: 'complete', valueNorm: input.target ? 0.2 : 1 },
    });
  }

  return steps;
}

export const dfsRecursiveDefinition: AlgorithmDefinition<GraphSearchInput, GraphTreePayload> = {
  id: 'G02',
  slug: 'depth-first-search-recursive',
  name: 'Depth-First Search (Recursive)',
  category: 'searching',
  subcategory: 'Graph & Heuristic Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Depth-First-Search-Recursive.js',
  stageType: 'graph-tree',
  summary:
    'Plunges along each branch recursively via the call stack before backtracking to unvisited neighbors.',
  complexity: {
    timeBest: 'O(V + E)',
    timeAverage: 'O(V + E)',
    timeWorst: 'O(V + E)',
    space: 'O(V)',
  },
  code: DFS_RECURSIVE_CODE,
  defaultInput: REPO_DEFAULT_GRAPH_INPUT,
  presets: GRAPH_SEARCH_PRESETS,
  parseCustomInput: parseGraphSearchCustomInput,
  createRandomInput: createRandomGraphSearchInput,
  generateSteps: generateDfsRecursiveSteps,
};
