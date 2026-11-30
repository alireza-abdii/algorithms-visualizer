import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type UnionFindOperation =
  | { op: 'union'; u: number; v: number }
  | { op: 'find'; u: number }
  | { op: 'connected'; u: number; v: number }
  | { op: 'reset' };

export interface UnionFindInput {
  size: number;
  operations: readonly UnionFindOperation[];
}

const UNION_FIND_CODE = [
  'class UnionFind {',
  '  constructor(size) {',
  '    this.parent = Array.from({ length: size }, (_, i) => i);',
  '    this.rank = Array(size).fill(0);',
  '  }',
  '  find(u) {',
  '    if (this.parent[u] !== u) {',
  '      this.parent[u] = this.find(this.parent[u]); // path compression',
  '    }',
  '    return this.parent[u];',
  '  }',
  '  union(u, v) {',
  '    const rootU = this.find(u), rootV = this.find(v);',
  '    if (rootU === rootV) return false;',
  '    if (this.rank[rootU] > this.rank[rootV]) this.parent[rootV] = rootU;',
  '    else if (this.rank[rootU] < this.rank[rootV]) this.parent[rootU] = rootV;',
  '    else { this.parent[rootV] = rootU; this.rank[rootU]++; }',
  '    return true;',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: UnionFindInput = {
  size: 7,
  operations: [
    { op: 'union', u: 0, v: 1 },
    { op: 'union', u: 2, v: 3 },
    { op: 'union', u: 0, v: 2 },
    { op: 'union', u: 4, v: 5 },
    { op: 'union', u: 5, v: 6 },
    { op: 'union', u: 2, v: 6 },
    { op: 'find', u: 6 },
  ],
};

function buildForestPayload(
  parent: readonly number[],
  rank: readonly number[],
  nodeStates: Record<number, SemanticVizState> = {},
  edgeStates: Record<string, SemanticVizState> = {},
  telemetry?: Record<string, string | number>
): GraphTreePayload {
  const n = parent.length;
  const childrenMap = new Map<number, number[]>();
  const roots: number[] = [];

  for (let i = 0; i < n; i++) {
    childrenMap.set(i, []);
  }
  for (let i = 0; i < n; i++) {
    const p = parent[i] ?? i;
    if (p === i) {
      roots.push(i);
    } else {
      childrenMap.get(p)?.push(i);
    }
  }

  const coords = new Map<number, { x: number; y: number }>();
  let leafSlot = 0;

  function placeTree(node: number, depth: number): number {
    const children = childrenMap.get(node) ?? [];
    if (children.length === 0) {
      const x = 44 + leafSlot * 68;
      leafSlot++;
      coords.set(node, { x, y: 44 + depth * 74 });
      return x;
    }
    const childXs = children.map((child) => placeTree(child, depth + 1));
    const minX = childXs[0] ?? 44;
    const maxX = childXs[childXs.length - 1] ?? 44;
    const midX = Math.round((minX + maxX) / 2);
    coords.set(node, { x: midX, y: 44 + depth * 74 });
    return midX;
  }

  for (const r of roots) {
    placeTree(r, 0);
  }

  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];

  for (let i = 0; i < n; i++) {
    const pos = coords.get(i) ?? { x: 44 + i * 68, y: 44 };
    const isRoot = parent[i] === i;
    nodes.push({
      id: String(i),
      label: String(i),
      x: pos.x,
      y: pos.y,
      badge: isRoot ? `r:${rank[i] ?? 0}` : `p:${parent[i] ?? i}`,
      state: nodeStates[i] ?? (isRoot ? 'sorted' : 'default'),
    });

    const p = parent[i] ?? i;
    if (p !== i) {
      const eId = `${i}->${p}`;
      edges.push({
        id: eId,
        from: String(i),
        to: String(p),
        state: edgeStates[eId] ?? 'default',
      });
    }
  }

  return {
    kind: 'graph-tree',
    nodes,
    edges,
    directed: true,
    backingArray: parent.map((p, idx) => `[${idx}] p=${p}, r=${rank[idx] ?? 0}`),
    distanceTable: {
      components: roots.length,
      ...(telemetry ?? {}),
    },
  };
}

function parsePair(raw: string): [number, number] | null {
  const parts = raw
    .trim()
    .split(/[-:\s,]+/)
    .map(Number)
    .filter((n) => Number.isInteger(n));
  if (parts.length < 2) return null;
  return [parts[0] ?? 0, parts[1] ?? 0];
}

function parseSingleNode(raw: string): number | null {
  const first = Number(raw.trim().split(/[-:\s,]+/)[0]);
  return Number.isInteger(first) ? first : null;
}

export function parseUnionFindCustomInput(raw: string): UnionFindInput | null {
  const sections = raw.split('|').map((s) => s.trim());
  let size = 7;
  let opsText = raw;

  if (sections.length > 1) {
    const maybeSize = Number(sections[0]);
    if (!Number.isInteger(maybeSize) || maybeSize < 3 || maybeSize > 10) {
      return null;
    }
    size = maybeSize;
    opsText = sections[1] ?? '';
  }

  const tokens = opsText
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 20) {
    return null;
  }

  const operations: UnionFindOperation[] = [];
  for (const token of tokens) {
    const unionMatch = /^(?:union|merge|join)\s*\(?\s*([^)]+)\s*\)?$/i.exec(token);
    if (unionMatch?.[1]) {
      const pair = parsePair(unionMatch[1]);
      if (!pair) return null;
      operations.push({ op: 'union', u: pair[0], v: pair[1] });
      continue;
    }

    const connMatch = /^(?:connected|same|eq)\s*\(?\s*([^)]+)\s*\)?$/i.exec(token);
    if (connMatch?.[1]) {
      const pair = parsePair(connMatch[1]);
      if (!pair) return null;
      operations.push({ op: 'connected', u: pair[0], v: pair[1] });
      continue;
    }

    const findMatch = /^(?:find|root)\s*\(?\s*([^)]+)\s*\)?$/i.exec(token);
    if (findMatch?.[1]) {
      const u = parseSingleNode(findMatch[1]);
      if (u === null) return null;
      operations.push({ op: 'find', u });
      continue;
    }

    if (token.toLowerCase().replace(/[()]/g, '') === 'reset') {
      operations.push({ op: 'reset' });
      continue;
    }

    const pair = parsePair(token);
    if (pair) {
      operations.push({ op: 'union', u: pair[0], v: pair[1] });
      continue;
    }
    return null;
  }

  return { size, operations };
}

export function generateUnionFindSteps(
  input: UnionFindInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const size = Math.max(3, Math.min(10, input.size));
  const steps: VisualizationStep<GraphTreePayload>[] = [];
  let parent = Array.from({ length: size }, (_, i) => i);
  let rank = Array<number>(size).fill(0);

  let comparisons = 0;
  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: buildForestPayload(parent, rank, {}, {}, { init: `${size} singletons` }),
    highlights: {},
    activeLines: [1, 2, 3, 4],
    explanation: `Initialize ${size} disjoint sets (each node points to itself with rank 0).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  function animatedFind(u: number, opContext: string): number {
    const start = Math.max(0, Math.min(size - 1, u));
    const path: number[] = [];
    let curr = start;
    while (true) {
      path.push(curr);
      arrayAccesses++;
      comparisons++;
      const p = parent[curr] ?? curr;
      if (p === curr) break;
      curr = p;
    }
    const root = curr;

    const traceNodeStates: Record<number, SemanticVizState> = {};
    const traceEdgeStates: Record<string, SemanticVizState> = {};
    for (let i = 0; i < path.length; i++) {
      const nodeId = path[i]!;
      traceNodeStates[nodeId] = nodeId === root ? 'found' : 'compare';
      if (i + 1 < path.length) {
        traceEdgeStates[`${nodeId}->${path[i + 1]}`] = 'active';
      }
    }

    steps.push({
      id: stepId++,
      payload: buildForestPayload(parent, rank, traceNodeStates, traceEdgeStates, {
        op: opContext,
        find: `${start} → root ${root}`,
      }),
      highlights: traceNodeStates,
      activeLines: [6, 7, 10],
      explanation:
        path.length === 1
          ? `find(${start}): node ${start} is already its own root.`
          : `find(${start}): climb parent chain ${path.join(' → ')} to root ${root}.`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        recursionDepth: path.length,
        steps: stepId,
      }),
      soundEvent: { type: 'compare', valueNorm: root / Math.max(1, size - 1) },
    });

    // Compress non-root path nodes directly onto root when path length >= 3
    const compressedNodes: number[] = [];
    for (const nodeId of path) {
      if (nodeId !== root && parent[nodeId] !== root) {
        parent[nodeId] = root;
        compressedNodes.push(nodeId);
        arrayAccesses++;
        swaps++;
      }
    }

    if (compressedNodes.length > 0) {
      const compStates: Record<number, SemanticVizState> = { [root]: 'found' };
      const compEdges: Record<string, SemanticVizState> = {};
      for (const nid of compressedNodes) {
        compStates[nid] = 'swap';
        compEdges[`${nid}->${root}`] = 'found';
      }
      steps.push({
        id: stepId++,
        payload: buildForestPayload(parent, rank, compStates, compEdges, {
          compressed: compressedNodes.join(', '),
          root,
        }),
        highlights: compStates,
        activeLines: [8],
        explanation: `Path compression: flatten parent[${compressedNodes.join(', ')}] directly → ${root} so future lookups take O(1)!`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps,
          arrayAccesses,
          recursionDepth: path.length,
          steps: stepId,
        }),
        soundEvent: { type: 'swap', valueNorm: 0.8 },
      });
    }

    return root;
  }

  for (const operation of input.operations) {
    if (operation.op === 'union') {
      const u = Math.max(0, Math.min(size - 1, operation.u));
      const v = Math.max(0, Math.min(size - 1, operation.v));
      const rootU = animatedFind(u, `union(${u}, ${v})`);
      const rootV = animatedFind(v, `union(${u}, ${v})`);
      comparisons++;

      if (rootU === rootV) {
        steps.push({
          id: stepId++,
          payload: buildForestPayload(
            parent,
            rank,
            { [rootU]: 'pivot', [u]: 'active', [v]: 'active' },
            {},
            { op: `union(${u}, ${v})`, status: `already connected (root=${rootU})` }
          ),
          highlights: { [rootU]: 'pivot' },
          activeLines: [13, 14],
          explanation: `union(${u}, ${v}): both share root ${rootU} — already in the same set (skip edge to prevent cycle).`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        });
        continue;
      }

      const rankU = rank[rootU] ?? 0;
      const rankV = rank[rootV] ?? 0;
      arrayAccesses += 2;
      comparisons++;

      let chosenRoot = rootU;
      let attachedRoot = rootV;
      let ruleLine = 15;
      let tieBumped = false;

      if (rankU > rankV) {
        parent[rootV] = rootU;
        chosenRoot = rootU;
        attachedRoot = rootV;
        ruleLine = 15;
      } else if (rankU < rankV) {
        parent[rootU] = rootV;
        chosenRoot = rootV;
        attachedRoot = rootU;
        ruleLine = 16;
      } else {
        parent[rootV] = rootU;
        rank[rootU] = rankU + 1;
        chosenRoot = rootU;
        attachedRoot = rootV;
        ruleLine = 17;
        tieBumped = true;
      }
      swaps++;
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: buildForestPayload(
          parent,
          rank,
          { [chosenRoot]: 'found', [attachedRoot]: 'active' },
          { [`${attachedRoot}->${chosenRoot}`]: 'found' },
          {
            merged: `${attachedRoot} → ${chosenRoot}`,
            rank: `${chosenRoot}:${rank[chosenRoot] ?? 0}`,
          }
        ),
        highlights: { [chosenRoot]: 'found', [attachedRoot]: 'active' },
        activeLines: [ruleLine, 18],
        explanation: tieBumped
          ? `union(${u}, ${v}): equal rank (${rankU} === ${rankV}) — attach ${attachedRoot} under ${chosenRoot} and increment rank[${chosenRoot}] → ${rank[chosenRoot]}.`
          : `union(${u}, ${v}): attach lower-rank root ${attachedRoot} under higher-rank root ${chosenRoot} (keeping tree shallow).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: 0.9 },
      });
    } else if (operation.op === 'find') {
      const u = Math.max(0, Math.min(size - 1, operation.u));
      const root = animatedFind(u, `find(${u})`);
      steps.push({
        id: stepId++,
        payload: buildForestPayload(
          parent,
          rank,
          { [root]: 'found', [u]: 'active' },
          {},
          {
            op: `find(${u})`,
            representative: root,
          }
        ),
        highlights: { [root]: 'found' },
        activeLines: [10],
        explanation: `find(${u}) returns set representative ${root}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
    } else if (operation.op === 'connected') {
      const u = Math.max(0, Math.min(size - 1, operation.u));
      const v = Math.max(0, Math.min(size - 1, operation.v));
      const ru = animatedFind(u, `connected(${u}, ${v})`);
      const rv = animatedFind(v, `connected(${u}, ${v})`);
      comparisons++;
      const same = ru === rv;

      steps.push({
        id: stepId++,
        payload: buildForestPayload(
          parent,
          rank,
          { [ru]: same ? 'found' : 'compare', [rv]: same ? 'found' : 'compare' },
          {},
          { query: `${u} ~ ${v}`, connected: same ? 'true' : 'false' }
        ),
        highlights: { [ru]: same ? 'found' : 'compare', [rv]: same ? 'found' : 'compare' },
        activeLines: [13, 14],
        explanation: same
          ? `connected(${u}, ${v}): find(${u}) === find(${v}) === ${ru} → true (same component).`
          : `connected(${u}, ${v}): root ${ru} !== root ${rv} → false (disjoint sets).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: same ? 'found' : 'compare', valueNorm: same ? 1 : 0.3 },
      });
    } else if (operation.op === 'reset') {
      parent = Array.from({ length: size }, (_, i) => i);
      rank = Array<number>(size).fill(0);
      steps.push({
        id: stepId++,
        payload: buildForestPayload(parent, rank, {}, {}, { reset: `${size} singletons` }),
        highlights: {},
        activeLines: [2, 3, 4],
        explanation: `Reset all ${size} nodes back into independent singleton sets.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      });
    }
  }

  return steps;
}

export const unionFindDefinition: AlgorithmDefinition<UnionFindInput, GraphTreePayload> = {
  id: 'D10',
  slug: 'union-find',
  name: 'Disjoint Set (Union-Find)',
  category: 'data-structures',
  subcategory: 'Hashing & Sets',
  source: 'added',
  stageType: 'graph-tree',
  summary:
    'Forest of parent-pointer trees supporting union by rank and find with path compression.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(α(n))',
    timeWorst: 'O(α(n))',
    space: 'O(n)',
  },
  code: UNION_FIND_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'rank-compression',
      label: 'Union-by-Rank & Path Compression',
      description: 'Builds a multi-level component and then flattens parent pointers via find(6).',
      data: DEFAULT_INPUT,
    },
    {
      id: 'kruskal-mst',
      label: 'Kruskal MST Edge Merges',
      description: 'Simulates merging edges from Kruskal.js (5 vertices) with cycle detection.',
      data: {
        size: 5,
        operations: [
          { op: 'union', u: 0, v: 1 },
          { op: 'union', u: 1, v: 2 },
          { op: 'union', u: 1, v: 4 },
          { op: 'union', u: 0, v: 3 },
          { op: 'union', u: 2, v: 4 }, // already connected!
          { op: 'connected', u: 3, v: 4 },
        ],
      },
    },
    {
      id: 'binomial-rank',
      label: 'Equal-Rank Binomial Tree (Rank 3)',
      description: 'Pairs equal-rank trees sequentially so ranks climb 0 → 1 → 2 → 3 cleanly.',
      data: {
        size: 8,
        operations: [
          { op: 'union', u: 0, v: 1 },
          { op: 'union', u: 2, v: 3 },
          { op: 'union', u: 0, v: 2 },
          { op: 'union', u: 4, v: 5 },
          { op: 'union', u: 6, v: 7 },
          { op: 'union', u: 4, v: 6 },
          { op: 'union', u: 0, v: 4 },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty 7-Set Interactive Sandbox',
      description: 'Starts with 7 singleton components for interactive union and find calls.',
      data: { size: 7, operations: [] },
    },
  ],
  parseCustomInput: parseUnionFindCustomInput,
  createRandomInput: (): UnionFindInput => {
    const size = 7;
    const ops: UnionFindOperation[] = [];
    for (let i = 0; i < 5; i++) {
      const u = Math.floor(Math.random() * size);
      const v = Math.floor(Math.random() * size);
      if (u !== v) {
        ops.push({ op: 'union', u, v });
      }
    }
    ops.push({ op: 'find', u: size - 1 });
    return { size, operations: ops };
  },
  interactiveOps: [
    {
      id: 'union',
      label: 'union(u-v)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'u-v or u (e.g. 0-4)',
      defaultValue: '0-4',
      apply: (current, rawValue) => {
        const pair = parsePair(rawValue);
        if (!pair) return null;
        return {
          ...current,
          operations: [...current.operations, { op: 'union', u: pair[0], v: pair[1] }],
        };
      },
    },
    {
      id: 'find',
      label: 'find(u)',
      variant: 'outline',
      requiresValue: true,
      valuePlaceholder: 'node (e.g. 6)',
      defaultValue: '6',
      apply: (current, rawValue) => {
        const u = parseSingleNode(rawValue);
        if (u === null) return null;
        return {
          ...current,
          operations: [...current.operations, { op: 'find', u }],
        };
      },
    },
    {
      id: 'connected',
      label: 'connected(u-v)',
      variant: 'outline',
      requiresValue: true,
      valuePlaceholder: 'u-v (e.g. 0-4)',
      defaultValue: '0-4',
      apply: (current, rawValue) => {
        const pair = parsePair(rawValue);
        if (!pair) return null;
        return {
          ...current,
          operations: [...current.operations, { op: 'connected', u: pair[0], v: pair[1] }],
        };
      },
    },
    {
      id: 'reset',
      label: 'reset()',
      variant: 'destructive',
      apply: (current) => ({
        ...current,
        operations: [...current.operations, { op: 'reset' }],
      }),
    },
  ],
  generateSteps: generateUnionFindSteps,
};
