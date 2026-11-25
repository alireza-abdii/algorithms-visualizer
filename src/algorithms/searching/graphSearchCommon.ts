import type {
  GraphEdgeItem,
  GraphNodeItem,
  InputPreset,
  SemanticVizState,
} from '@/types/visualization';

export interface GraphSearchInput {
  adjacency: Record<string, readonly string[]>;
  start: string;
  directed: boolean;
  target?: string;
}

export const REPO_DEFAULT_GRAPH_INPUT: GraphSearchInput = {
  adjacency: {
    A: ['B', 'C'],
    B: ['D', 'E'],
    C: ['F'],
    D: [],
    E: ['F'],
    F: [],
  },
  start: 'A',
  directed: true,
};

export const GRAPH_SEARCH_PRESETS: readonly InputPreset<GraphSearchInput>[] = [
  {
    id: 'repo-dag',
    label: 'Repo DAG (Start A)',
    description: 'Exact directed graph from the source repo (A→B,C; B→D,E; C→F; E→F).',
    data: REPO_DEFAULT_GRAPH_INPUT,
  },
  {
    id: 'binary-tree',
    label: 'Layered Tree (9 Nodes)',
    description: 'Balanced branching hierarchy contrasting breadth wave fronts vs deep paths.',
    data: {
      adjacency: {
        A: ['B', 'C'],
        B: ['D', 'E'],
        C: ['F', 'G'],
        D: ['H', 'I'],
        E: [],
        F: [],
        G: [],
        H: [],
        I: [],
      },
      start: 'A',
      directed: true,
    },
  },
  {
    id: 'cyclic-mesh',
    label: 'Cyclic Mesh (Visited Guard)',
    description: 'Contains cycles (C→S, E→B) demonstrating visited-set loop prevention.',
    data: {
      adjacency: {
        S: ['A', 'B'],
        A: ['C', 'D'],
        B: ['D', 'E'],
        C: ['S', 'G'],
        D: ['G'],
        E: ['B', 'G'],
        G: [],
      },
      start: 'S',
      directed: true,
    },
  },
  {
    id: 'target-goal',
    label: 'Target Search (A → H)',
    description: 'Halts traversal immediately once goal vertex H is visited.',
    data: {
      adjacency: {
        A: ['B', 'C'],
        B: ['D', 'E'],
        C: ['F', 'G'],
        D: [],
        E: ['H'],
        F: ['H'],
        G: [],
        H: [],
      },
      start: 'A',
      directed: true,
      target: 'H',
    },
  },
];

export function parseGraphSearchCustomInput(raw: string): GraphSearchInput | null {
  const [graphSectionRaw, controlSectionRaw] = raw.split('|');
  const graphSection = (graphSectionRaw ?? '').trim();
  if (!graphSection) {
    return null;
  }

  const adjacency: Record<string, string[]> = {};
  const nodeOrder: string[] = [];

  const registerNode = (id: string) => {
    if (!adjacency[id]) {
      adjacency[id] = [];
      nodeOrder.push(id);
    }
  };

  const clauses = graphSection
    .split(/[;\n]+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  for (const clause of clauses) {
    const arrowIdx = clause.indexOf('->');
    const colonIdx = clause.indexOf(':');
    const splitIdx = arrowIdx !== -1 ? arrowIdx : colonIdx;
    const sepLen = arrowIdx !== -1 ? 2 : 1;

    if (splitIdx === -1) {
      const single = clause.trim();
      if (single) {
        registerNode(single);
      }
      continue;
    }

    const from = clause.slice(0, splitIdx).trim();
    if (!from) {
      continue;
    }
    registerNode(from);

    const neighborsRaw = clause.slice(splitIdx + sepLen).trim();
    if (neighborsRaw.length > 0) {
      const neighbors = neighborsRaw
        .split(/[,\s]+/)
        .map((n) => n.trim())
        .filter((n) => n.length > 0);
      for (const nb of neighbors) {
        registerNode(nb);
        if (!adjacency[from]?.includes(nb)) {
          adjacency[from]?.push(nb);
        }
      }
    }
  }

  if (nodeOrder.length < 2 || nodeOrder.length > 14) {
    return null;
  }

  let start = nodeOrder[0] ?? 'A';
  let target: string | undefined;

  if (controlSectionRaw !== undefined && controlSectionRaw.trim().length > 0) {
    const controlParts = controlSectionRaw.split(/->|,/).map((s) => s.trim());
    if (controlParts[0] && adjacency[controlParts[0]]) {
      start = controlParts[0];
    }
    if (controlParts[1] && adjacency[controlParts[1]]) {
      target = controlParts[1];
    }
  }

  return {
    adjacency,
    start,
    directed: true,
    ...(target ? { target } : {}),
  };
}

export function createRandomGraphSearchInput(): GraphSearchInput {
  const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const adjacency: Record<string, string[]> = {};
  for (const label of labels) {
    adjacency[label] = [];
  }

  for (let i = 1; i < labels.length; i++) {
    const child = labels[i];
    const parent = labels[Math.floor(Math.random() * i)];
    if (child && parent) {
      adjacency[parent]?.push(child);
    }
  }

  for (let i = 0; i < labels.length - 1; i++) {
    const from = labels[i];
    const to = labels[Math.min(labels.length - 1, i + 1 + Math.floor(Math.random() * 2))];
    if (from && to && from !== to && !adjacency[from]?.includes(to) && Math.random() < 0.45) {
      adjacency[from]?.push(to);
    }
  }

  return {
    adjacency,
    start: 'A',
    directed: true,
  };
}

export interface GraphLayout {
  nodes: readonly GraphNodeItem[];
  edges: readonly GraphEdgeItem[];
}

export function buildGraphLayout(input: GraphSearchInput): GraphLayout {
  const allIds = Object.keys(input.adjacency);
  const depthMap = new Map<string, number>();
  const queue: string[] = [];

  if (input.adjacency[input.start]) {
    depthMap.set(input.start, 0);
    queue.push(input.start);
  }

  while (queue.length > 0) {
    const curr = queue.shift();
    if (!curr) {
      continue;
    }
    const currDepth = depthMap.get(curr) ?? 0;
    for (const nb of input.adjacency[curr] ?? []) {
      if (!depthMap.has(nb)) {
        depthMap.set(nb, currDepth + 1);
        queue.push(nb);
      }
    }
  }

  let fallbackDepth = (Math.max(0, ...depthMap.values()) || 0) + 1;
  for (const id of allIds) {
    if (!depthMap.has(id)) {
      depthMap.set(id, fallbackDepth);
      fallbackDepth++;
    }
  }

  const layers = new Map<number, string[]>();
  for (const id of allIds) {
    const d = depthMap.get(id) ?? 0;
    const bucket = layers.get(d);
    if (bucket) {
      bucket.push(id);
    } else {
      layers.set(d, [id]);
    }
  }

  const centerX = 240;
  const xGap = 112;
  const yGap = 86;

  const nodes: GraphNodeItem[] = [];
  const sortedDepths = [...layers.keys()].sort((a, b) => a - b);

  for (const d of sortedDepths) {
    const layerIds = layers.get(d) ?? [];
    const totalWidth = (layerIds.length - 1) * xGap;
    const startX = centerX - totalWidth / 2;
    layerIds.forEach((id, idx) => {
      nodes.push({
        id,
        label: id,
        x: Math.round(startX + idx * xGap),
        y: 44 + d * yGap,
      });
    });
  }

  const edges: GraphEdgeItem[] = [];
  for (const from of allIds) {
    for (const to of input.adjacency[from] ?? []) {
      edges.push({
        id: `${from}->${to}`,
        from,
        to,
      });
    }
  }

  return { nodes, edges };
}

export function decorateGraphNodes(
  nodes: readonly GraphNodeItem[],
  visitedOrder: Map<string, number>,
  nodeStates: Record<string, SemanticVizState>,
  target?: string
): GraphNodeItem[] {
  return nodes.map((node) => {
    const order = visitedOrder.get(node.id);
    const badge =
      order !== undefined ? `#${order}` : target === node.id ? 'goal' : undefined;
    return {
      ...node,
      state: nodeStates[node.id] ?? (visitedOrder.has(node.id) ? 'sorted' : 'default'),
      ...(badge !== undefined ? { badge } : {}),
    };
  });
}

export function decorateGraphEdges(
  edges: readonly GraphEdgeItem[],
  edgeStates: Record<string, SemanticVizState>
): GraphEdgeItem[] {
  return edges.map((edge) => ({
    ...edge,
    state: edgeStates[edge.id] ?? 'default',
  }));
}

export function buildVisitStatusTable(
  nodes: readonly GraphNodeItem[],
  visitedOrder: Map<string, number>,
  extraLabel?: (id: string) => string | undefined
): Record<string, string> {
  const table: Record<string, string> = {};
  for (const node of nodes) {
    const ord = visitedOrder.get(node.id);
    const suffix = extraLabel?.(node.id);
    table[node.id] =
      ord !== undefined ? `#${ord}${suffix ? ` (${suffix})` : ''}` : 'unvisited';
  }
  return table;
}
