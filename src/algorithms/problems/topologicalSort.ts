import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface DagInput {
  adjacency: Record<string, readonly string[]>;
}

const TOPO_SORT_CODE = [
  'const topologicalSort = (graph) => {',
  '  const inDegree = {}, order = [], queue = [];',
  '  for (const u in graph) inDegree[u] = 0;',
  '  for (const u in graph) for (const v of graph[u]) inDegree[v]++;',
  '  for (const u in inDegree) if (inDegree[u] === 0) queue.push(u);',
  '',
  '  while (queue.length > 0) {',
  '    const u = queue.shift(); order.push(u);',
  '    for (const v of graph[u]) {',
  '      inDegree[v]--;',
  '      if (inDegree[v] === 0) queue.push(v);',
  '    }',
  '  }',
  '  return order.length === Object.keys(graph).length ? order : null; // cycle check',
  '};',
].join('\n');

const DEFAULT_DAG: DagInput = {
  adjacency: {
    Init: ['Parse'],
    Parse: ['AST'],
    AST: ['Types', 'IR'],
    Types: ['Emit'],
    IR: ['Emit'],
    Emit: ['Bundle'],
    Bundle: [],
  },
};

const DAG_PRESETS: readonly InputPreset<DagInput>[] = [
  {
    id: 'build-pipeline',
    label: 'Compiler Build Pipeline (7 Tasks)',
    description: 'Ordered compiler stages resolving parallel TypeCheck & IR dependencies before Emit.',
    data: DEFAULT_DAG,
  },
  {
    id: 'course-prereqs',
    label: 'CS Curriculum Graph (6 Courses)',
    description: 'Course prerequisites scheduling CS101/Math before Algorithms and Systems.',
    data: {
      adjacency: {
        CS101: ['DSA', 'Web'],
        Math: ['DSA', 'ML'],
        DSA: ['AI', 'ML'],
        Web: [],
        ML: ['AI'],
        AI: [],
      },
    },
  },
  {
    id: 'diamond-dag',
    label: 'Diamond Parallel DAG (A–F)',
    description: 'Fan-out & fan-in task graph demonstrating in-degree decrement synchronization.',
    data: {
      adjacency: {
        A: ['B', 'C'],
        B: ['D', 'E'],
        C: ['E'],
        D: ['F'],
        E: ['F'],
        F: [],
      },
    },
  },
  {
    id: 'cycle-trap',
    label: 'Cyclic Graph Error (Non-DAG)',
    description: 'Contains cycle B→C→D→B so Kahn peels A then halts with cycle vertices stuck at inDegree > 0.',
    data: {
      adjacency: {
        A: ['B'],
        B: ['C'],
        C: ['D'],
        D: ['B'],
      },
    },
  },
];

export function parseDagCustomInput(raw: string): DagInput | null {
  const clauses = raw
    .split(/[;\n]+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
  if (clauses.length === 0) return null;

  const adjacency: Record<string, string[]> = {};
  const ensure = (id: string) => {
    if (!adjacency[id]) adjacency[id] = [];
  };

  for (const clause of clauses) {
    const sep = clause.includes('->') ? '->' : ':';
    const idx = clause.indexOf(sep);
    if (idx === -1) {
      ensure(clause.trim());
      continue;
    }
    const u = clause.slice(0, idx).trim();
    if (!u) continue;
    ensure(u);
    const rhs = clause.slice(idx + sep.length).trim();
    if (!rhs) continue;
    for (const v of rhs.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean)) {
      ensure(v);
      if (!adjacency[u]?.includes(v)) adjacency[u]?.push(v);
    }
  }

  const keys = Object.keys(adjacency);
  if (keys.length < 2 || keys.length > 10) return null;
  return { adjacency };
}

function buildDagLayout(adjacency: Record<string, readonly string[]>): {
  nodes: readonly GraphNodeItem[];
  edges: readonly GraphEdgeItem[];
} {
  const ids = Object.keys(adjacency);
  const inDeg: Record<string, number> = {};
  for (const id of ids) inDeg[id] = 0;
  for (const u of ids) {
    for (const v of adjacency[u] ?? []) {
      inDeg[v] = (inDeg[v] ?? 0) + 1;
    }
  }

  // Assign layered column by longest prerequisite chain (handles cycles cleanly too)
  const layer = new Map<string, number>();
  const q = ids.filter((id) => inDeg[id] === 0);
  for (const id of q) layer.set(id, 0);

  let guard = 0;
  while (q.length > 0 && guard < ids.length * ids.length) {
    guard++;
    const u = q.shift()!;
    const lu = layer.get(u) ?? 0;
    for (const v of adjacency[u] ?? []) {
      const prev = layer.get(v) ?? -1;
      if (lu + 1 > prev && lu + 1 <= ids.length) {
        layer.set(v, lu + 1);
        q.push(v);
      }
    }
  }

  let fallbackCol = Math.max(0, ...layer.values()) + 1;
  for (const id of ids) {
    if (!layer.has(id)) {
      layer.set(id, fallbackCol++);
    }
  }

  const cols = new Map<number, string[]>();
  for (const id of ids) {
    const c = layer.get(id) ?? 0;
    const bucket = cols.get(c);
    if (bucket) bucket.push(id);
    else cols.set(c, [id]);
  }

  const nodes: GraphNodeItem[] = [];
  for (const c of [...cols.keys()].sort((a, b) => a - b)) {
    const colIds = cols.get(c) ?? [];
    const totalH = (colIds.length - 1) * 86;
    const startY = 140 - totalH / 2;
    colIds.forEach((id, rIdx) => {
      nodes.push({
        id,
        label: id,
        x: 60 + c * 110,
        y: Math.round(startY + rIdx * 86),
      });
    });
  }

  const edges: GraphEdgeItem[] = [];
  for (const u of ids) {
    for (const v of adjacency[u] ?? []) {
      edges.push({ id: `${u}->${v}`, from: u, to: v });
    }
  }

  return { nodes, edges };
}

export function generateTopologicalSortSteps(
  input: DagInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const layout = buildDagLayout(input.adjacency);
  const ids = layout.nodes.map((n) => n.id);
  const V = ids.length;
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  const inDegree: Record<string, number> = {};
  for (const id of ids) inDegree[id] = 0;
  for (const u of ids) {
    for (const v of input.adjacency[u] ?? []) {
      inDegree[v] = (inDegree[v] ?? 0) + 1;
    }
  }

  const queue: string[] = [];
  const order: string[] = [];
  const orderPos = new Map<string, number>();
  const peeledEdges = new Set<string>();
  let comparisons = 0;
  let stepId = 0;

  const makePayload = (
    nodeStates: Record<string, SemanticVizState>,
    edgeStates: Record<string, SemanticVizState>
  ): GraphTreePayload => {
    const mergedEdges: Record<string, SemanticVizState> = {};
    for (const eId of peeledEdges) mergedEdges[eId] = 'eliminated';
    Object.assign(mergedEdges, edgeStates);

    const nodes = layout.nodes.map((n) => {
      const pos = orderPos.get(n.id);
      const deg = inDegree[n.id] ?? 0;
      return {
        ...n,
        badge: pos !== undefined ? `#${pos}` : `in:${deg}`,
        state: nodeStates[n.id] ?? (pos !== undefined ? 'sorted' : deg === 0 ? 'active' : 'default'),
      };
    });

    const edges = layout.edges.map((e) => ({
      ...e,
      state: mergedEdges[e.id] ?? 'default',
    }));

    const table: Record<string, string | number> = {};
    for (const id of ids) {
      const pos = orderPos.get(id);
      table[id] = pos !== undefined ? `#${pos} (done)` : `in=${inDegree[id]}`;
    }

    return {
      kind: 'graph-tree',
      nodes,
      edges,
      directed: true,
      backingArray: order.map((id, i) => `${i + 1}:${id}`),
      auxiliaryQueueOrStack: [...queue],
      auxiliaryLabel: 'Zero-Indegree Ready Queue (front → back)',
      distanceTable: table,
    };
  };

  steps.push({
    id: stepId++,
    payload: makePayload({}, {}),
    highlights: {},
    activeLines: [1, 2, 3, 4],
    explanation: `Compute incoming edge degrees for all ${V} vertices.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const id of ids) {
    comparisons++;
    if (inDegree[id] === 0) {
      queue.push(id);
    }
  }

  steps.push({
    id: stepId++,
    payload: makePayload(
      Object.fromEntries(queue.map((id) => [id, 'active' as const])),
      {}
    ),
    highlights: Object.fromEntries(queue.map((id) => [id, 'active' as const])),
    activeLines: [5],
    explanation:
      queue.length > 0
        ? `Enqueue all vertices with inDegree === 0: [${queue.join(', ')}].`
        : 'No vertex has inDegree === 0 — graph immediately deadlocks with a cycle!',
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
  });

  while (queue.length > 0) {
    const u = queue.shift()!;
    order.push(u);
    orderPos.set(u, order.length);

    steps.push({
      id: stepId++,
      payload: makePayload({ [u]: 'found' }, {}),
      highlights: { [u]: 'found' },
      activeLines: [7, 8],
      explanation: `Dequeue ready vertex "${u}" → append #${order.length} to topological order: [${order.join(' → ')}].`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: { type: 'found', valueNorm: order.length / Math.max(1, V) },
    });

    for (const v of input.adjacency[u] ?? []) {
      const edgeId = `${u}->${v}`;
      peeledEdges.add(edgeId);
      inDegree[v] = (inDegree[v] ?? 1) - 1;
      comparisons++;
      const nowReady = inDegree[v] === 0;
      if (nowReady) {
        queue.push(v);
      }

      steps.push({
        id: stepId++,
        payload: makePayload(
          { [u]: 'found', [v]: nowReady ? 'active' : 'compare' },
          { [edgeId]: 'compare' }
        ),
        highlights: { [u]: 'found', [v]: nowReady ? 'active' : 'compare' },
        activeLines: nowReady ? [9, 10, 11] : [9, 10],
        explanation: nowReady
          ? `Peel edge ${u}→${v}: inDegree["${v}"] drops to 0 → enqueue "${v}"!`
          : `Peel edge ${u}→${v}: decrement inDegree["${v}"] → ${inDegree[v]}.`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: order.length / Math.max(1, V) },
      });
    }
  }

  const isDag = order.length === V;
  const cyclicNodes = ids.filter((id) => !orderPos.has(id));

  steps.push({
    id: stepId++,
    payload: makePayload(
      isDag
        ? {}
        : Object.fromEntries(cyclicNodes.map((id) => [id, 'swap' as const])),
      {}
    ),
    highlights: isDag
      ? {}
      : Object.fromEntries(cyclicNodes.map((id) => [id, 'swap' as const])),
    activeLines: [14],
    explanation: isDag
      ? `Kahn's Topological Sort complete! Valid linear order: ${order.join(' → ')}.`
      : `Cycle detected! Processed ${order.length}/${V} vertices; remaining [${cyclicNodes.join(', ')}] form a cycle (return null).`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: isDag ? 1 : 0.2 },
  });

  return steps;
}

export const topologicalSortDefinition: AlgorithmDefinition<DagInput, GraphTreePayload> = {
  id: 'P08',
  slug: 'topological-sort',
  name: "Topological Sort (Kahn's DAG)",
  category: 'problems',
  subcategory: 'Graph Shortest Paths & MST',
  source: 'added',
  stageType: 'graph-tree',
  summary:
    'Repeatedly dequeues zero-indegree vertices and peels outgoing edges to order a DAG linearly.',
  complexity: {
    timeBest: 'O(V + E)',
    timeAverage: 'O(V + E)',
    timeWorst: 'O(V + E)',
    space: 'O(V)',
  },
  code: TOPO_SORT_CODE,
  defaultInput: DEFAULT_DAG,
  presets: DAG_PRESETS,
  parseCustomInput: parseDagCustomInput,
  createRandomInput: (): DagInput => {
    const labels = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
    const adjacency: Record<string, string[]> = {};
    for (const label of labels) adjacency[label] = [];
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        if (Math.random() < 0.42) {
          adjacency[labels[i]!]?.push(labels[j]!);
        }
      }
    }
    return { adjacency };
  },
  generateSteps: generateTopologicalSortSteps,
};
