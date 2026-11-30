import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type BstOperation =
  | { op: 'insert'; value: number }
  | { op: 'search'; value: number }
  | { op: 'delete'; value: number }
  | { op: 'inorder' }
  | { op: 'preorder' }
  | { op: 'postorder' }
  | { op: 'levelorder' }
  | { op: 'clear' };

export interface BstInput {
  operations: readonly BstOperation[];
}

interface BstNode {
  id: string;
  value: number;
  left: BstNode | null;
  right: BstNode | null;
}

const BST_CODE = [
  'class BinarySearchTree {',
  '  insert(node, val) {',
  '    if (!node) return new Node(val);',
  '    if (val < node.val) node.left = this.insert(node.left, val);',
  '    else if (val > node.val) node.right = this.insert(node.right, val);',
  '    return node;',
  '  }',
  '  search(node, val) {',
  '    if (!node || node.val === val) return node;',
  '    return val < node.val ? this.search(node.left, val) : this.search(node.right, val);',
  '  }',
  '  delete(node, val) {',
  '    if (!node) return null;',
  '    if (val < node.val) { node.left = this.delete(node.left, val); return node; }',
  '    if (val > node.val) { node.right = this.delete(node.right, val); return node; }',
  '    if (!node.left) return node.right;',
  '    if (!node.right) return node.left;',
  '    const succ = minNode(node.right); node.val = succ.val;',
  '    node.right = this.delete(node.right, succ.val); return node;',
  '  }',
  '  traverse(mode) { /* Inorder | Preorder | Postorder | Level-Order */ }',
  '}',
].join('\n');

const DEFAULT_INPUT: BstInput = {
  operations: [
    { op: 'insert', value: 40 },
    { op: 'insert', value: 20 },
    { op: 'insert', value: 60 },
    { op: 'insert', value: 10 },
    { op: 'insert', value: 30 },
    { op: 'insert', value: 50 },
    { op: 'insert', value: 70 },
    { op: 'delete', value: 40 },
    { op: 'inorder' },
  ],
};

function countNodes(node: BstNode | null): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function buildBstGraphPayload(
  root: BstNode | null,
  nodeStates: Record<string, SemanticVizState> = {},
  edgeStates: Record<string, SemanticVizState> = {},
  nodeBadges: Record<string, string | number> = {},
  auxItems?: readonly string[],
  auxLabel?: string,
  telemetry?: Record<string, string | number>
): GraphTreePayload {
  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];
  let rank = 0;

  function layoutInorder(node: BstNode | null, depth: number): void {
    if (!node) return;
    layoutInorder(node.left, depth + 1);

    const x = 48 + rank * 66;
    const y = 40 + depth * 74;
    rank++;

    const badge = nodeBadges[node.id];
    nodes.push({
      id: node.id,
      label: String(node.value),
      x,
      y,
      state: nodeStates[node.id] ?? 'default',
      ...(badge !== undefined ? { badge } : {}),
    });

    if (node.left) {
      const eId = `${node.id}->${node.left.id}`;
      edges.push({
        id: eId,
        from: node.id,
        to: node.left.id,
        label: 'L',
        state: edgeStates[eId] ?? 'default',
      });
    }
    if (node.right) {
      const eId = `${node.id}->${node.right.id}`;
      edges.push({
        id: eId,
        from: node.id,
        to: node.right.id,
        label: 'R',
        state: edgeStates[eId] ?? 'default',
      });
    }

    layoutInorder(node.right, depth + 1);
  }

  layoutInorder(root, 0);

  return {
    kind: 'graph-tree',
    nodes,
    edges,
    directed: true,
    ...(auxItems !== undefined ? { auxiliaryQueueOrStack: auxItems } : {}),
    ...(auxLabel ? { auxiliaryLabel: auxLabel } : {}),
    ...(telemetry ? { distanceTable: telemetry } : {}),
  };
}

function parseOperationToken(token: string): BstOperation | null {
  const trimmed = token.trim();
  if (!trimmed) return null;

  const insertMatch = /^(?:insert|add|push)\s*\(?\s*([^)\s,]+)\s*\)?$/i.exec(trimmed);
  if (insertMatch?.[1]) {
    const num = Number(insertMatch[1]);
    return Number.isFinite(num) ? { op: 'insert', value: num } : null;
  }

  const searchMatch = /^(?:search|find)\s*\(?\s*([^)\s,]+)\s*\)?$/i.exec(trimmed);
  if (searchMatch?.[1]) {
    const num = Number(searchMatch[1]);
    return Number.isFinite(num) ? { op: 'search', value: num } : null;
  }

  const delMatch = /^(?:delete|remove)\s*\(?\s*([^)\s,]+)\s*\)?$/i.exec(trimmed);
  if (delMatch?.[1]) {
    const num = Number(delMatch[1]);
    return Number.isFinite(num) ? { op: 'delete', value: num } : null;
  }

  const lower = trimmed.toLowerCase().replace(/[\s()-]/g, '');
  if (lower === 'inorder') return { op: 'inorder' };
  if (lower === 'preorder') return { op: 'preorder' };
  if (lower === 'postorder') return { op: 'postorder' };
  if (lower === 'levelorder' || lower === 'bfs') return { op: 'levelorder' };
  if (lower === 'clear') return { op: 'clear' };

  const num = Number(trimmed);
  return Number.isFinite(num) ? { op: 'insert', value: num } : null;
}

export function parseBstCustomInput(raw: string): BstInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 24) {
    return null;
  }

  const operations: BstOperation[] = [];
  for (const token of tokens) {
    const parsed = parseOperationToken(token);
    if (!parsed) return null;
    operations.push(parsed);
  }
  return { operations };
}

export function generateBstSteps(input: BstInput): readonly VisualizationStep<GraphTreePayload>[] {
  const steps: VisualizationStep<GraphTreePayload>[] = [];
  let root: BstNode | null = null;
  let nextUid = 0;
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const normOf = (val: number) => Math.max(0.08, Math.min(1, (Math.abs(val) % 100) / 100));

  steps.push({
    id: stepId++,
    payload: buildBstGraphPayload(null, {}, {}, {}, undefined, undefined, {
      root: 'null',
      nodes: 0,
    }),
    highlights: {},
    activeLines: [1],
    explanation: 'Initialize empty Binary Search Tree (root = null).',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'insert') {
      const val = operation.value;
      if (!root) {
        root = { id: `bst-${nextUid++}`, value: val, left: null, right: null };
        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(
            root,
            { [root.id]: 'found' },
            {},
            { [root.id]: 'root' },
            undefined,
            undefined,
            { op: `insert(${val})`, nodes: countNodes(root) }
          ),
          highlights: { [root.id]: 'found' },
          activeLines: [2, 3],
          explanation: `Tree is empty — insert ${val} as root node.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: normOf(val) },
        });
        continue;
      }

      let curr: BstNode | null = root;
      let depth = 1;
      const edgeStates: Record<string, SemanticVizState> = {};

      while (curr) {
        comparisons++;
        if (val === curr.value) {
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              { [curr.id]: 'pivot' },
              edgeStates,
              {},
              undefined,
              undefined,
              {
                op: `insert(${val})`,
                status: 'duplicate skipped',
              }
            ),
            highlights: { [curr.id]: 'pivot' },
            activeLines: [4, 5],
            explanation: `${val} === node ${curr.value}: duplicate keys skipped in standard BST.`,
            metrics: createMetricSnapshot({ comparisons, recursionDepth: depth, steps: stepId }),
          });
          break;
        }

        const goLeft: boolean = val < curr.value;
        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(
            root,
            { [curr.id]: 'compare' },
            edgeStates,
            {},
            undefined,
            undefined,
            {
              comparing: `${val} ${goLeft ? '<' : '>'} ${curr.value}`,
              branch: goLeft ? 'left' : 'right',
            }
          ),
          highlights: { [curr.id]: 'compare' },
          activeLines: goLeft ? [4] : [5],
          explanation: `${val} ${goLeft ? '<' : '>'} ${curr.value} — descend ${goLeft ? 'left' : 'right'} child.`,
          metrics: createMetricSnapshot({ comparisons, recursionDepth: depth, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: normOf(curr.value) },
        });

        const nextNode: BstNode | null = goLeft ? curr.left : curr.right;
        if (nextNode) {
          edgeStates[`${curr.id}->${nextNode.id}`] = 'active';
          curr = nextNode;
          depth++;
        } else {
          const inserted: BstNode = { id: `bst-${nextUid++}`, value: val, left: null, right: null };
          if (goLeft) curr.left = inserted;
          else curr.right = inserted;
          const newEdgeId = `${curr.id}->${inserted.id}`;
          edgeStates[newEdgeId] = 'found';

          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              { [inserted.id]: 'found' },
              edgeStates,
              { [inserted.id]: 'new' },
              undefined,
              undefined,
              { op: `insert(${val})`, nodes: countNodes(root) }
            ),
            highlights: { [inserted.id]: 'found' },
            activeLines: [3],
            explanation: `Attach new leaf ${val} as ${goLeft ? 'left' : 'right'} child of ${curr.value}.`,
            metrics: createMetricSnapshot({
              comparisons,
              recursionDepth: depth + 1,
              steps: stepId,
            }),
            soundEvent: { type: 'swap', valueNorm: normOf(val) },
          });
          break;
        }
      }
    } else if (operation.op === 'search') {
      const val = operation.value;
      let curr: BstNode | null = root;
      let depth = 1;
      const edgeStates: Record<string, SemanticVizState> = {};
      let foundNode: BstNode | null = null;

      while (curr) {
        comparisons++;
        if (curr.value === val) {
          foundNode = curr;
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              { [curr.id]: 'found' },
              edgeStates,
              { [curr.id]: 'hit' },
              undefined,
              undefined,
              { search: val, result: 'found' }
            ),
            highlights: { [curr.id]: 'found' },
            activeLines: [9],
            explanation: `search(${val}): reached ${curr.value} === ${val} — target found at depth ${depth}!`,
            metrics: createMetricSnapshot({ comparisons, recursionDepth: depth, steps: stepId }),
            soundEvent: { type: 'found', valueNorm: normOf(val) },
          });
          break;
        }

        const goLeft: boolean = val < curr.value;
        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(
            root,
            { [curr.id]: 'compare' },
            edgeStates,
            {},
            undefined,
            undefined,
            {
              search: val,
              probe: curr.value,
            }
          ),
          highlights: { [curr.id]: 'compare' },
          activeLines: [10],
          explanation: `${val} ${goLeft ? '<' : '>'} ${curr.value} — follow ${goLeft ? 'left' : 'right'} subtree.`,
          metrics: createMetricSnapshot({ comparisons, recursionDepth: depth, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: normOf(curr.value) },
        });

        const nextNode: BstNode | null = goLeft ? curr.left : curr.right;
        if (nextNode) {
          edgeStates[`${curr.id}->${nextNode.id}`] = 'active';
        }
        curr = nextNode;
        depth++;
      }

      if (!foundNode) {
        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(root, {}, edgeStates, {}, undefined, undefined, {
            search: val,
            result: 'null',
          }),
          highlights: {},
          activeLines: [9],
          explanation: `search(${val}): reached null branch — key ${val} is not in BST.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        });
      }
    } else if (operation.op === 'delete') {
      const val = operation.value;

      function deleteRecursive(
        node: BstNode | null,
        target: number,
        depth: number
      ): BstNode | null {
        if (!node) {
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(root, {}, {}, {}, undefined, undefined, {
              delete: target,
              status: 'not found',
            }),
            highlights: {},
            activeLines: [13],
            explanation: `delete(${target}): reached null — key not present in tree.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
          });
          return null;
        }

        comparisons++;
        if (target < node.value) {
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              { [node.id]: 'compare' },
              {},
              {},
              undefined,
              undefined,
              {
                delete: target,
                at: node.value,
              }
            ),
            highlights: { [node.id]: 'compare' },
            activeLines: [14],
            explanation: `${target} < ${node.value} — search left child for deletion.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
            soundEvent: { type: 'compare', valueNorm: normOf(node.value) },
          });
          node.left = deleteRecursive(node.left, target, depth + 1);
          return node;
        }

        if (target > node.value) {
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              { [node.id]: 'compare' },
              {},
              {},
              undefined,
              undefined,
              {
                delete: target,
                at: node.value,
              }
            ),
            highlights: { [node.id]: 'compare' },
            activeLines: [15],
            explanation: `${target} > ${node.value} — search right child for deletion.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
            soundEvent: { type: 'compare', valueNorm: normOf(node.value) },
          });
          node.right = deleteRecursive(node.right, target, depth + 1);
          return node;
        }

        // Found node to delete
        if (!node.left && !node.right) {
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              { [node.id]: 'swap' },
              {},
              { [node.id]: 'leaf' },
              undefined,
              undefined,
              {
                case: 'Leaf removal',
                target: node.value,
              }
            ),
            highlights: { [node.id]: 'swap' },
            activeLines: [16],
            explanation: `Case 1 (Leaf): ${node.value} has no children — unlink directly.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
            soundEvent: { type: 'swap', valueNorm: normOf(node.value) },
          });
          swaps++;
          return null;
        }

        if (!node.left || !node.right) {
          const soleChild = node.left ?? node.right;
          steps.push({
            id: stepId++,
            payload: buildBstGraphPayload(
              root,
              {
                [node.id]: 'swap',
                ...(soleChild ? { [soleChild.id]: 'active' } : {}),
              },
              {},
              { [node.id]: '1-child' },
              undefined,
              undefined,
              { case: 'Single-child splice', target: node.value }
            ),
            highlights: { [node.id]: 'swap' },
            activeLines: node.left ? [17] : [16],
            explanation: `Case 2 (Single Child): promote child ${soleChild?.value ?? 'null'} in place of ${node.value}.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
            soundEvent: { type: 'swap', valueNorm: normOf(node.value) },
          });
          swaps++;
          return soleChild;
        }

        // Case 3: Two children -> find min in right subtree
        let succ = node.right;
        while (succ.left) {
          comparisons++;
          succ = succ.left;
        }

        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(
            root,
            { [node.id]: 'swap', [succ.id]: 'pivot' },
            {},
            { [succ.id]: 'succ' },
            undefined,
            undefined,
            { case: 'Two children', target: node.value, successor: succ.value }
          ),
          highlights: { [node.id]: 'swap', [succ.id]: 'pivot' },
          activeLines: [18],
          explanation: `Case 3 (Two Children): locate inorder successor min(right) = ${succ.value}, copy value into node, then remove successor.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'found', valueNorm: normOf(succ.value) },
        });

        node.value = succ.value;
        swaps++;
        node.right = deleteRecursive(node.right, succ.value, depth + 1);
        return node;
      }

      root = deleteRecursive(root, val, 1);
      steps.push({
        id: stepId++,
        payload: buildBstGraphPayload(root, {}, {}, {}, undefined, undefined, {
          op: `delete(${val})`,
          nodes: countNodes(root),
        }),
        highlights: {},
        activeLines: [19],
        explanation: `Deletion step for ${val} settled (tree has ${countNodes(root)} nodes).`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      });
    } else if (
      operation.op === 'inorder' ||
      operation.op === 'preorder' ||
      operation.op === 'postorder' ||
      operation.op === 'levelorder'
    ) {
      const visitedSeq: string[] = [];
      const visitedOrderBadges: Record<string, string | number> = {};
      const nodeStates: Record<string, SemanticVizState> = {};
      const modeTitle =
        operation.op === 'inorder'
          ? 'Inorder (L → Root → R)'
          : operation.op === 'preorder'
            ? 'Preorder (Root → L → R)'
            : operation.op === 'postorder'
              ? 'Postorder (L → R → Root)'
              : 'Level-Order (BFS Queue)';

      const recordVisit = (node: BstNode, depth: number) => {
        visitedSeq.push(String(node.value));
        visitedOrderBadges[node.id] = `#${visitedSeq.length}`;
        nodeStates[node.id] = 'found';
        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(
            root,
            { ...nodeStates, [node.id]: 'active' },
            {},
            { ...visitedOrderBadges },
            [...visitedSeq],
            modeTitle,
            { mode: operation.op, visited: visitedSeq.length }
          ),
          highlights: { [node.id]: 'active' },
          activeLines: [21],
          explanation: `${modeTitle}: visit ${node.value} (#${visitedSeq.length}) → [${visitedSeq.join(', ')}].`,
          metrics: createMetricSnapshot({ comparisons, recursionDepth: depth, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: normOf(node.value) },
        });
      };

      const walkDfs = (node: BstNode | null, depth: number) => {
        if (!node) return;
        if (operation.op === 'preorder') recordVisit(node, depth);
        walkDfs(node.left, depth + 1);
        if (operation.op === 'inorder') recordVisit(node, depth);
        walkDfs(node.right, depth + 1);
        if (operation.op === 'postorder') recordVisit(node, depth);
      };

      if (operation.op === 'levelorder') {
        const q: BstNode[] = root ? [root] : [];
        while (q.length > 0) {
          const curr = q.shift();
          if (!curr) continue;
          recordVisit(curr, 1);
          if (curr.left) q.push(curr.left);
          if (curr.right) q.push(curr.right);
        }
      } else {
        walkDfs(root, 1);
      }

      if (visitedSeq.length === 0) {
        steps.push({
          id: stepId++,
          payload: buildBstGraphPayload(root, {}, {}, {}, [], modeTitle, { mode: operation.op }),
          highlights: {},
          activeLines: [21],
          explanation: `${modeTitle}: tree is empty — output [].`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        });
      }
    } else if (operation.op === 'clear') {
      root = null;
      steps.push({
        id: stepId++,
        payload: buildBstGraphPayload(null, {}, {}, {}, undefined, undefined, {
          root: 'null',
          nodes: 0,
        }),
        highlights: {},
        activeLines: [1],
        explanation: 'clear(): reset BST root = null.',
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      });
    }
  }

  return steps;
}

export const bstDefinition: AlgorithmDefinition<BstInput, GraphTreePayload> = {
  id: 'D06',
  slug: 'binary-search-tree',
  name: 'Binary Search Tree (BST)',
  category: 'data-structures',
  subcategory: 'Trees & Priority Queues',
  source: 'added',
  stageType: 'graph-tree',
  summary:
    'Ordered binary tree supporting search, insert, 3-case delete, and inorder/preorder/postorder/level traversals.',
  complexity: {
    timeBest: 'O(log n)',
    timeAverage: 'O(log n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: BST_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'balanced-delete',
      label: '3-Case Delete & Inorder',
      description:
        'Builds a 7-node balanced BST, removes root 40 via successor 50, and verifies sorted Inorder.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'all-traversals',
      label: 'Compare 4 Traversal Modes',
      description: 'Runs Preorder, Inorder, Postorder, and Level-Order over the same 5-node tree.',
      data: {
        operations: [
          { op: 'insert', value: 25 },
          { op: 'insert', value: 15 },
          { op: 'insert', value: 35 },
          { op: 'insert', value: 10 },
          { op: 'insert', value: 20 },
          { op: 'preorder' },
          { op: 'inorder' },
          { op: 'postorder' },
          { op: 'levelorder' },
        ],
      },
    },
    {
      id: 'sorted-skew',
      label: 'Sorted Skew (O(n) Worst Case)',
      description: 'Inserting ascending keys degenerates BST into a right-leaning linked chain.',
      data: {
        operations: [
          { op: 'insert', value: 10 },
          { op: 'insert', value: 20 },
          { op: 'insert', value: 30 },
          { op: 'insert', value: 40 },
          { op: 'insert', value: 50 },
          { op: 'search', value: 50 },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts empty for interactive BST insertions, deletions, and traversals.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseBstCustomInput,
  createRandomInput: (): BstInput => {
    const unique = new Set<number>();
    while (unique.size < 6) {
      unique.add(Math.floor(Math.random() * 88) + 4);
    }
    const vals = [...unique];
    const ops: BstOperation[] = vals.map((value) => ({ op: 'insert', value }));
    ops.push({ op: 'inorder' });
    return { operations: ops };
  },
  interactiveOps: [
    {
      id: 'insert',
      label: 'insert(val)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'number (e.g. 35)',
      defaultValue: '35',
      apply: (current, rawValue) => {
        const num = Number(rawValue.trim());
        if (!Number.isFinite(num)) return null;
        return { operations: [...current.operations, { op: 'insert', value: num }] };
      },
    },
    {
      id: 'search',
      label: 'search(val)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const num = Number(rawValue.trim());
        if (!Number.isFinite(num)) return null;
        return { operations: [...current.operations, { op: 'search', value: num }] };
      },
    },
    {
      id: 'delete',
      label: 'delete(val)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const num = Number(rawValue.trim());
        if (!Number.isFinite(num)) return null;
        return { operations: [...current.operations, { op: 'delete', value: num }] };
      },
    },
    {
      id: 'inorder',
      label: 'inorder()',
      variant: 'outline',
      apply: (current) => ({ operations: [...current.operations, { op: 'inorder' }] }),
    },
    {
      id: 'preorder',
      label: 'preorder()',
      variant: 'outline',
      apply: (current) => ({ operations: [...current.operations, { op: 'preorder' }] }),
    },
    {
      id: 'postorder',
      label: 'postorder()',
      variant: 'outline',
      apply: (current) => ({ operations: [...current.operations, { op: 'postorder' }] }),
    },
    {
      id: 'levelorder',
      label: 'levelorder()',
      variant: 'outline',
      apply: (current) => ({ operations: [...current.operations, { op: 'levelorder' }] }),
    },
    {
      id: 'clear',
      label: 'clear()',
      variant: 'destructive',
      apply: (current) => ({ operations: [...current.operations, { op: 'clear' }] }),
    },
  ],
  generateSteps: generateBstSteps,
};
