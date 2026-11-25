import type {
  GraphEdgeItem,
  GraphNodeItem,
  InputPreset,
  SemanticVizState,
} from '@/types/visualization';

export interface WeightedGraphInput {
  adjacency: Record<string, Record<string, number>>;
  start: string;
  directed: boolean;
}

export const REPO_DIAMOND_GRAPH_INPUT: WeightedGraphInput = {
  adjacency: {
    A: { B: 1, C: 4 },
    B: { A: 1, C: 2, D: 5 },
    C: { A: 4, B: 2, D: 1 },
    D: { B: 5, C: 1 },
  },
  start: 'A',
  directed: false,
};

export const SHORTEST_PATH_PRESETS: readonly InputPreset<WeightedGraphInput>[] = [
  {
    id: 'repo-diamond',
    label: 'Repo Diamond Graph (A–D)',
    description: 'Exact 4-node weighted diamond from Problems/ (BFS counts unweighted hops = 1 per edge).',
    data: REPO_DIAMOND_GRAPH_INPUT,
  },
  {
    id: 'six-node-mesh',
    label: '6-Vertex Routing Mesh (A–F)',
    description: 'Contrasts hop count (1 edge) vs multi-hop weighted detours.',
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
    id: 'hop-ladder',
    label: 'Layered 7-Node Graph',
    description: 'Multi-level breadth wave fronts across 3 hop layers.',
    data: {
      adjacency: {
        A: { B: 2, C: 3 },
        B: { A: 2, D: 4, E: 1 },
        C: { A: 3, E: 5, F: 2 },
        D: { B: 4, G: 3 },
        E: { B: 1, C: 5, G: 6 },
        F: { C: 2, G: 1 },
        G: { D: 3, E: 6, F: 1 },
      },
      start: 'A',
      directed: false,
    },
  },
  {
    id: 'disconnected',
    label: 'Disconnected Island (∞)',
    description: 'Vertices X–Y are unreachable from A, remaining at ∞ distance.',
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

export function canonicalEdgeKey(u: string, v: string, directed: boolean): string {
  if (directed) {
    return `${u}->${v}`;
  }
  return u < v ? `${u}-${v}` : `${v}-${u}`;
}

export function parseWeightedGraphCustomInput(
  raw: string,
  defaultDirected = false
): WeightedGraphInput | null {
  const [graphSection, startRaw] = raw.split('|');
  const clauses = (graphSection ?? '')
    .split(/[;\n]+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
  if (clauses.length === 0) {
    return null;
  }

  const adjacency: Record<string, Record<string, number>> = {};
  const ensureNode = (id: string) => {
    if (!adjacency[id]) {
      adjacency[id] = {};
    }
  };

  for (const clause of clauses) {
    const colonIdx = clause.indexOf(':');
    if (colonIdx === -1) {
      ensureNode(clause.trim());
      continue;
    }
    const from = clause.slice(0, colonIdx).trim();
    if (!from) continue;
    ensureNode(from);

    const rest = clause.slice(colonIdx + 1).trim();
    if (!rest) continue;

    for (const token of rest.split(',')) {
      const pair = token.trim();
      if (!pair) continue;
      const [nbRaw, wRaw] = pair.split(/[=:]/).map((s) => s.trim());
      if (!nbRaw) continue;
      const w = wRaw !== undefined ? Number(wRaw) : 1;
      const weight = Number.isFinite(w) ? w : 1;
      ensureNode(nbRaw);
      adjacency[from]![nbRaw] = weight;
      if (!defaultDirected) {
        adjacency[nbRaw]![from] = weight;
      }
    }
  }

  const keys = Object.keys(adjacency);
  if (keys.length < 2 || keys.length > 10) {
    return null;
  }

  const startCandidate = startRaw?.trim();
  const start =
    startCandidate && adjacency[startCandidate] ? startCandidate : (keys[0] ?? 'A');

  return { adjacency, start, directed: defaultDirected };
}

export function createRandomWeightedGraphInput(allowNegative = false): WeightedGraphInput {
  const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
  const adjacency: Record<string, Record<string, number>> = {};
  for (const label of labels) {
    adjacency[label] = {};
  }

  const randomWeight = () =>
    allowNegative
      ? Math.floor(Math.random() * 11) - 2
      : Math.floor(Math.random() * 8) + 1;

  for (let i = 1; i < labels.length; i++) {
    const to = labels[i]!;
    const from = labels[Math.floor(Math.random() * i)]!;
    const w = randomWeight();
    adjacency[from]![to] = w;
    if (!allowNegative) {
      adjacency[to]![from] = w;
    }
  }

  for (let i = 0; i < labels.length - 1; i++) {
    const from = labels[i]!;
    const to = labels[i + 1 + Math.floor(Math.random() * Math.max(1, labels.length - 1 - i))];
    if (to && from !== to && adjacency[from]?.[to] === undefined && Math.random() < 0.5) {
      const w = randomWeight();
      adjacency[from]![to] = w;
      if (!allowNegative) {
        adjacency[to]![from] = w;
      }
    }
  }

  return { adjacency, start: 'A', directed: allowNegative };
}

export function buildWeightedGraphLayout(
  input: WeightedGraphInput,
  includeWeights: boolean
): {
  nodes: readonly GraphNodeItem[];
  edges: readonly GraphEdgeItem[];
} {
  const ids = Object.keys(input.adjacency);
  const positions = new Map<string, { x: number; y: number }>();

  // Classic diamond coordinate polish for 4-node A-B-C-D preset
  if (
    ids.length === 4 &&
    ids.includes('A') &&
    ids.includes('B') &&
    ids.includes('C') &&
    ids.includes('D')
  ) {
    positions.set('A', { x: 100, y: 140 });
    positions.set('B', { x: 240, y: 56 });
    positions.set('C', { x: 240, y: 224 });
    positions.set('D', { x: 380, y: 140 });
  } else {
    const cx = 240;
    const cy = 140;
    const rx = Math.max(110, ids.length * 24);
    const ry = Math.max(85, ids.length * 16);
    ids.forEach((id, idx) => {
      const angle = Math.PI + (idx / ids.length) * Math.PI * 2;
      positions.set(id, {
        x: Math.round(cx + Math.cos(angle) * rx),
        y: Math.round(cy + Math.sin(angle) * ry),
      });
    });
  }

  const nodes: GraphNodeItem[] = ids.map((id) => {
    const pos = positions.get(id) ?? { x: 240, y: 140 };
    return {
      id,
      label: id,
      x: pos.x,
      y: pos.y,
    };
  });

  const edges: GraphEdgeItem[] = [];
  const seenUndirected = new Set<string>();

  for (const from of ids) {
    const neighbors = input.adjacency[from] ?? {};
    for (const [to, weight] of Object.entries(neighbors)) {
      const eId = canonicalEdgeKey(from, to, input.directed);
      if (!input.directed) {
        if (seenUndirected.has(eId)) continue;
        seenUndirected.add(eId);
      }
      edges.push({
        id: eId,
        from,
        to,
        ...(includeWeights ? { weight } : {}),
      });
    }
  }

  return { nodes, edges };
}

export function decorateWeightedGraph(
  layout: { nodes: readonly GraphNodeItem[]; edges: readonly GraphEdgeItem[] },
  distances: Record<string, number>,
  nodeStates: Record<string, SemanticVizState>,
  edgeStates: Record<string, SemanticVizState>,
  settledNodes?: Set<string>
): {
  nodes: GraphNodeItem[];
  edges: GraphEdgeItem[];
  distanceTable: Record<string, string | number>;
} {
  const distanceTable: Record<string, string | number> = {};

  const nodes: GraphNodeItem[] = layout.nodes.map((node) => {
    const d = distances[node.id];
    const displayDist = d !== undefined && Number.isFinite(d) ? d : '∞';
    distanceTable[node.id] = displayDist;
    const baseState: SemanticVizState = settledNodes?.has(node.id)
      ? 'sorted'
      : d !== undefined && Number.isFinite(d)
        ? 'active'
        : 'default';

    return {
      ...node,
      badge: `d:${displayDist}`,
      state: nodeStates[node.id] ?? baseState,
    };
  });

  const edges: GraphEdgeItem[] = layout.edges.map((edge) => ({
    ...edge,
    state: edgeStates[edge.id] ?? 'default',
  }));

  return { nodes, edges, distanceTable };
}
