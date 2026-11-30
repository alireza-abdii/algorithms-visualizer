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

const DIJKSTRA_CODE = [
  'const dijkstra = (graph, start) => {',
  '  const distances = {}, visited = {}, minHeap = new MinHeap();',
  '  for (const node in graph) distances[node] = Infinity;',
  '  distances[start] = 0;',
  '  minHeap.insert(start, 0);',
  '',
  '  while (!minHeap.isEmpty()) {',
  '    const { node: u, distance: d } = minHeap.extractMin();',
  '    if (visited[u]) continue;',
  '    visited[u] = true;',
  '',
  '    for (const v in graph[u]) {',
  '      const newDist = d + graph[u][v];',
  '      if (newDist < distances[v]) {',
  '        distances[v] = newDist;',
  '        minHeap.insert(v, newDist);',
  '      }',
  '    }',
  '  }',
  '  return distances;',
  '};',
].join('\n');

interface HeapItem {
  node: string;
  distance: number;
}

class DijkstraMinHeap {
  readonly items: HeapItem[] = [];

  insert(node: string, distance: number): void {
    this.items.push({ node, distance });
    let idx = this.items.length - 1;
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      if (
        (this.items[idx]?.distance ?? Infinity) >= (this.items[parentIdx]?.distance ?? Infinity)
      ) {
        break;
      }
      const tmp = this.items[idx]!;
      this.items[idx] = this.items[parentIdx]!;
      this.items[parentIdx] = tmp;
      idx = parentIdx;
    }
  }

  extractMin(): HeapItem | undefined {
    if (this.items.length === 0) return undefined;
    if (this.items.length === 1) return this.items.pop();
    const min = this.items[0];
    this.items[0] = this.items.pop()!;
    let idx = 0;
    while (true) {
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;
      let smallest = idx;
      if (
        left < this.items.length &&
        (this.items[left]?.distance ?? Infinity) < (this.items[smallest]?.distance ?? Infinity)
      ) {
        smallest = left;
      }
      if (
        right < this.items.length &&
        (this.items[right]?.distance ?? Infinity) < (this.items[smallest]?.distance ?? Infinity)
      ) {
        smallest = right;
      }
      if (smallest === idx) break;
      const tmp = this.items[idx]!;
      this.items[idx] = this.items[smallest]!;
      this.items[smallest] = tmp;
      idx = smallest;
    }
    return min;
  }

  snapshotLabels(): string[] {
    return [...this.items]
      .sort((a, b) => a.distance - b.distance)
      .map((entry) => `${entry.node}:${entry.distance}`);
  }

  get isEmpty(): boolean {
    return this.items.length === 0;
  }
}

export function generateDijkstraSteps(
  input: WeightedGraphInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildWeightedGraphLayout(input, true);
  const totalNodes = Math.max(1, layout.nodes.length);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const distances: Record<string, number> = {};
  for (const node of layout.nodes) {
    distances[node.id] = Infinity;
  }
  distances[input.start] = 0;

  const visited = new Set<string>();
  const parentEdge = new Map<string, string>();
  const minHeap = new DijkstraMinHeap();
  minHeap.insert(input.start, 0);

  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const buildPayload = (
    nodeStates: Record<string, SemanticVizState>,
    edgeStates: Record<string, SemanticVizState>
  ): GraphTreePayload => {
    const activeTreeEdges: Record<string, SemanticVizState> = {};
    for (const edgeId of parentEdge.values()) {
      activeTreeEdges[edgeId] = 'sorted';
    }
    Object.assign(activeTreeEdges, edgeStates);

    const decorated = decorateWeightedGraph(
      layout,
      distances,
      nodeStates,
      activeTreeEdges,
      visited
    );
    return {
      kind: 'graph-tree',
      nodes: decorated.nodes,
      edges: decorated.edges,
      directed: input.directed,
      weighted: true,
      auxiliaryQueueOrStack: minHeap.snapshotLabels(),
      auxiliaryLabel: 'MinHeap Priority Queue (node:dist)',
      distanceTable: decorated.distanceTable,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload({ [input.start]: 'found' }, {}),
    highlights: { [input.start]: 'found' },
    activeLines: [1, 2, 3, 4, 5],
    explanation: `Initialize distances[*] = ∞, set distances["${input.start}"] = 0, and insert (${input.start}:0) into MinHeap.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (!minHeap.isEmpty) {
    const extracted = minHeap.extractMin();
    if (!extracted) break;

    const { node: u, distance: d } = extracted;
    comparisons++;

    if (visited.has(u)) {
      steps.push({
        id: stepId++,
        payload: buildPayload({ [u]: 'eliminated' }, {}),
        highlights: { [u]: 'eliminated' },
        activeLines: [8, 9],
        explanation: `ExtractMin popped stale entry (${u}:${d}) — "${u}" is already settled at distance ${distances[u]}, skip.`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      });
      continue;
    }

    visited.add(u);
    steps.push({
      id: stepId++,
      payload: buildPayload({ [u]: 'pivot' }, {}),
      highlights: { [u]: 'pivot' },
      activeLines: [8, 10],
      explanation: `ExtractMin greedily settles closest vertex "${u}" with shortest distance = ${d}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: { type: 'found', valueNorm: visited.size / totalNodes },
    });

    const neighbors = Object.entries(input.adjacency[u] ?? {});
    for (const [v, weight] of neighbors) {
      const edgeId = canonicalEdgeKey(u, v, input.directed);
      const newDist = d + weight;
      const oldDist = distances[v] ?? Infinity;
      comparisons++;

      if (visited.has(v)) {
        steps.push({
          id: stepId++,
          payload: buildPayload({ [u]: 'pivot' }, { [edgeId]: 'eliminated' }),
          highlights: { [u]: 'pivot' },
          activeLines: [12, 13],
          explanation: `Edge ${u} → ${v} (w=${weight}): "${v}" is already settled; skip.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        });
        continue;
      }

      if (newDist < oldDist) {
        distances[v] = newDist;
        parentEdge.set(v, edgeId);
        minHeap.insert(v, newDist);
        swaps++;

        steps.push({
          id: stepId++,
          payload: buildPayload({ [u]: 'pivot', [v]: 'active' }, { [edgeId]: 'found' }),
          highlights: { [u]: 'pivot', [v]: 'active' },
          activeLines: [13, 14, 15, 16],
          explanation: `Relax edge ${u} → ${v} (w=${weight}): ${d} + ${weight} = ${newDist} < ${Number.isFinite(oldDist) ? oldDist : '∞'}! Update distances["${v}"] = ${newDist} and push to MinHeap.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'swap', valueNorm: visited.size / totalNodes },
        });
      } else {
        steps.push({
          id: stepId++,
          payload: buildPayload({ [u]: 'pivot', [v]: 'compare' }, { [edgeId]: 'compare' }),
          highlights: { [u]: 'pivot', [v]: 'compare' },
          activeLines: [13, 14],
          explanation: `Inspect edge ${u} → ${v} (w=${weight}): ${d} + ${weight} = ${newDist} >= ${oldDist} — no improvement.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: visited.size / totalNodes },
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
    activeLines: [20],
    explanation: `Dijkstra complete! Optimal shortest distances from "${input.start}": { ${distSummary} }.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const dijkstraDefinition: AlgorithmDefinition<WeightedGraphInput, GraphTreePayload> = {
  id: 'P02',
  slug: 'dijkstra',
  name: "Dijkstra's Shortest Path",
  category: 'graphs',
  subcategory: 'Graph Shortest Paths & MST',
  source: 'repo',
  repoPath: 'Problems/Dijkstra.js',
  stageType: 'graph-tree',
  summary:
    'Greedily settles closest unvisited vertices using a MinHeap priority queue and relaxes outgoing edges.',
  complexity: {
    timeBest: 'O((V + E) log V)',
    timeAverage: 'O((V + E) log V)',
    timeWorst: 'O((V + E) log V)',
    space: 'O(V)',
  },
  code: DIJKSTRA_CODE,
  defaultInput: REPO_DIAMOND_GRAPH_INPUT,
  presets: SHORTEST_PATH_PRESETS,
  parseCustomInput: (raw) => parseWeightedGraphCustomInput(raw, false),
  createRandomInput: () => createRandomWeightedGraphInput(false),
  generateSteps: generateDijkstraSteps,
};
