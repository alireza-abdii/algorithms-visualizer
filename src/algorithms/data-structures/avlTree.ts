import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type AvlOperation =
  | { op: 'insert'; value: number }
  | { op: 'search'; value: number }
  | { op: 'delete'; value: number }
  | { op: 'clear' };

export interface AvlInput {
  operations: readonly AvlOperation[];
}

interface AvlNode {
  id: string;
  value: number;
  height: number;
  left: AvlNode | null;
  right: AvlNode | null;
}

const AVL_CODE = [
  'class AVLTree {',
  '  height(n) { return n ? n.height : 0; }',
  '  bf(n)     { return n ? this.height(n.left) - this.height(n.right) : 0; }',
  '  rotateRight(y) {',
  '    const x = y.left, T2 = x.right;',
  '    x.right = y; y.left = T2;',
  '    updateHeights(y, x); return x;',
  '  }',
  '  rotateLeft(x) {',
  '    const y = x.right, T2 = y.left;',
  '    y.left = x; x.right = T2;',
  '    updateHeights(x, y); return y;',
  '  }',
  '  rebalance(node) {',
  '    const b = this.bf(node);',
  '    if (b > 1 && this.bf(node.left) >= 0) return this.rotateRight(node);       // LL',
  '    if (b > 1) { node.left = this.rotateLeft(node.left); return this.rotateRight(node); } // LR',
  '    if (b < -1 && this.bf(node.right) <= 0) return this.rotateLeft(node);     // RR',
  '    if (b < -1) { node.right = this.rotateRight(node.right); return this.rotateLeft(node); } // RL',
  '    return node;',
  '  }',
  '  insert(node, val) {',
  '    if (!node) return new Node(val);',
  '    if (val < node.val) node.left = this.insert(node.left, val);',
  '    else if (val > node.val) node.right = this.insert(node.right, val);',
  '    updateHeight(node); return this.rebalance(node);',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: AvlInput = {
  operations: [
    { op: 'insert', value: 30 },
    { op: 'insert', value: 20 },
    { op: 'insert', value: 10 }, // triggers LL (Right Rotate)
    { op: 'insert', value: 40 },
    { op: 'insert', value: 50 }, // triggers RR (Left Rotate)
    { op: 'insert', value: 35 }, // triggers RL (Right-Left Rotate)
    { op: 'insert', value: 15 }, // triggers LR (Left-Right Rotate)
  ],
};

function h(node: AvlNode | null): number {
  return node ? node.height : 0;
}

function updateHeight(node: AvlNode): void {
  node.height = 1 + Math.max(h(node.left), h(node.right));
}

function balanceFactor(node: AvlNode | null): number {
  return node ? h(node.left) - h(node.right) : 0;
}

function formatBfBadge(bf: number): string {
  if (bf > 0) return `b:+${bf}`;
  return `b:${bf}`;
}

function countNodes(node: AvlNode | null): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function buildAvlPayload(
  root: AvlNode | null,
  nodeStates: Record<string, SemanticVizState> = {},
  edgeStates: Record<string, SemanticVizState> = {},
  telemetry?: Record<string, string | number>
): GraphTreePayload {
  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];
  let rank = 0;

  function layoutInorder(node: AvlNode | null, depth: number): void {
    if (!node) return;
    layoutInorder(node.left, depth + 1);

    const bf = balanceFactor(node);
    const x = 48 + rank * 68;
    const y = 40 + depth * 76;
    rank++;

    const inferredImbalance: SemanticVizState | undefined = Math.abs(bf) > 1 ? 'swap' : undefined;

    nodes.push({
      id: node.id,
      label: String(node.value),
      x,
      y,
      badge: formatBfBadge(bf),
      state: nodeStates[node.id] ?? inferredImbalance ?? 'default',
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
    ...(telemetry ? { distanceTable: telemetry } : {}),
  };
}

function parseOperationToken(token: string): AvlOperation | null {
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

  if (trimmed.toLowerCase().replace(/[()]/g, '') === 'clear') {
    return { op: 'clear' };
  }

  const num = Number(trimmed);
  return Number.isFinite(num) ? { op: 'insert', value: num } : null;
}

export function parseAvlCustomInput(raw: string): AvlInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 24) {
    return null;
  }

  const operations: AvlOperation[] = [];
  for (const token of tokens) {
    const parsed = parseOperationToken(token);
    if (!parsed) return null;
    operations.push(parsed);
  }
  return { operations };
}

export function generateAvlSteps(input: AvlInput): readonly VisualizationStep<GraphTreePayload>[] {
  const steps: VisualizationStep<GraphTreePayload>[] = [];
  let root: AvlNode | null = null;
  let nextUid = 0;
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const normOf = (val: number) => Math.max(0.08, Math.min(1, (Math.abs(val) % 100) / 100));

  function rotateRight(y: AvlNode): AvlNode {
    const x = y.left;
    if (!x) return y;
    const t2 = x.right;
    x.right = y;
    y.left = t2;
    updateHeight(y);
    updateHeight(x);
    return x;
  }

  function rotateLeft(x: AvlNode): AvlNode {
    const y = x.right;
    if (!y) return x;
    const t2 = y.left;
    y.left = x;
    x.right = t2;
    updateHeight(x);
    updateHeight(y);
    return y;
  }

  function rebalanceNode(
    node: AvlNode,
    replaceInParent: (next: AvlNode) => void,
    depth: number
  ): AvlNode {
    updateHeight(node);
    const bf = balanceFactor(node);

    if (bf > 1) {
      const leftChild = node.left;
      const leftBf = balanceFactor(leftChild);
      if (leftBf >= 0) {
        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [node.id]: 'swap', ...(leftChild ? { [leftChild.id]: 'pivot' } : {}) },
            {},
            { imbalance: `${node.value} (bf=+${bf})`, rotation: 'LL → Rotate Right' }
          ),
          highlights: { [node.id]: 'swap' },
          activeLines: [15, 16, 4, 5, 6],
          explanation: `LL Imbalance at ${node.value} (bf = +${bf}, left bf = ${leftBf}): perform Single Right Rotation.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'compare', valueNorm: normOf(node.value) },
        });

        const promoted = rotateRight(node);
        replaceInParent(promoted);
        swaps++;

        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [promoted.id]: 'found', [node.id]: 'sorted' },
            {},
            { rotated: `LL Complete`, newRoot: promoted.value, height: h(root) }
          ),
          highlights: { [promoted.id]: 'found' },
          activeLines: [7],
          explanation: `Right rotation complete: ${promoted.value} promoted with balanced heights.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'swap', valueNorm: normOf(promoted.value) },
        });
        return promoted;
      } else {
        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [node.id]: 'swap', ...(leftChild ? { [leftChild.id]: 'pivot' } : {}) },
            {},
            { imbalance: `${node.value} (bf=+${bf})`, rotation: 'LR Step 1/2: Left Rotate' }
          ),
          highlights: { [node.id]: 'swap' },
          activeLines: [17, 9, 10, 11],
          explanation: `LR Imbalance at ${node.value} (bf = +${bf}, left bf = ${leftBf}): Step 1/2 — Left Rotate left child ${leftChild?.value ?? ''}.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'compare', valueNorm: normOf(node.value) },
        });

        if (leftChild) {
          node.left = rotateLeft(leftChild);
          swaps++;
        }

        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [node.id]: 'pivot', ...(node.left ? { [node.left.id]: 'active' } : {}) },
            {},
            { rotation: 'LR Step 2/2: Right Rotate', pivot: node.value }
          ),
          highlights: { [node.id]: 'pivot' },
          activeLines: [17, 4, 5, 6],
          explanation: `LR Step 2/2 — Now rotate ${node.value} Right to restore balance.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'swap', valueNorm: normOf(node.value) },
        });

        const promoted = rotateRight(node);
        replaceInParent(promoted);
        swaps++;

        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [promoted.id]: 'found' },
            {},
            { rotated: 'LR Complete', newSubroot: promoted.value, height: h(root) }
          ),
          highlights: { [promoted.id]: 'found' },
          activeLines: [7],
          explanation: `LR double rotation complete: ${promoted.value} balanced between left and right subtrees.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'found', valueNorm: normOf(promoted.value) },
        });
        return promoted;
      }
    }

    if (bf < -1) {
      const rightChild = node.right;
      const rightBf = balanceFactor(rightChild);
      if (rightBf <= 0) {
        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [node.id]: 'swap', ...(rightChild ? { [rightChild.id]: 'pivot' } : {}) },
            {},
            { imbalance: `${node.value} (bf=${bf})`, rotation: 'RR → Rotate Left' }
          ),
          highlights: { [node.id]: 'swap' },
          activeLines: [18, 9, 10, 11],
          explanation: `RR Imbalance at ${node.value} (bf = ${bf}, right bf = ${rightBf}): perform Single Left Rotation.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'compare', valueNorm: normOf(node.value) },
        });

        const promoted = rotateLeft(node);
        replaceInParent(promoted);
        swaps++;

        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [promoted.id]: 'found', [node.id]: 'sorted' },
            {},
            { rotated: 'RR Complete', newSubroot: promoted.value, height: h(root) }
          ),
          highlights: { [promoted.id]: 'found' },
          activeLines: [12],
          explanation: `Left rotation complete: ${promoted.value} promoted cleanly.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'swap', valueNorm: normOf(promoted.value) },
        });
        return promoted;
      } else {
        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [node.id]: 'swap', ...(rightChild ? { [rightChild.id]: 'pivot' } : {}) },
            {},
            { imbalance: `${node.value} (bf=${bf})`, rotation: 'RL Step 1/2: Right Rotate' }
          ),
          highlights: { [node.id]: 'swap' },
          activeLines: [19, 4, 5, 6],
          explanation: `RL Imbalance at ${node.value} (bf = ${bf}, right bf = +${rightBf}): Step 1/2 — Right Rotate right child ${rightChild?.value ?? ''}.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'compare', valueNorm: normOf(node.value) },
        });

        if (rightChild) {
          node.right = rotateRight(rightChild);
          swaps++;
        }

        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [node.id]: 'pivot', ...(node.right ? { [node.right.id]: 'active' } : {}) },
            {},
            { rotation: 'RL Step 2/2: Left Rotate', pivot: node.value }
          ),
          highlights: { [node.id]: 'pivot' },
          activeLines: [19, 9, 10, 11],
          explanation: `RL Step 2/2 — Now rotate ${node.value} Left to restore AVL balance.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'swap', valueNorm: normOf(node.value) },
        });

        const promoted = rotateLeft(node);
        replaceInParent(promoted);
        swaps++;

        steps.push({
          id: stepId++,
          payload: buildAvlPayload(
            root,
            { [promoted.id]: 'found' },
            {},
            { rotated: 'RL Complete', newSubroot: promoted.value, height: h(root) }
          ),
          highlights: { [promoted.id]: 'found' },
          activeLines: [12],
          explanation: `RL double rotation complete: ${promoted.value} balanced between children.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'found', valueNorm: normOf(promoted.value) },
        });
        return promoted;
      }
    }

    return node;
  }

  steps.push({
    id: stepId++,
    payload: buildAvlPayload(null, {}, {}, { height: 0, nodes: 0 }),
    highlights: {},
    activeLines: [1],
    explanation: 'Initialize empty AVL Tree (invariant: |bf(node)| <= 1 for every node).',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'insert') {
      const val = operation.value;

      function insertRec(
        node: AvlNode | null,
        assignToParent: (next: AvlNode) => void,
        depth: number
      ): AvlNode {
        if (!node) {
          const created: AvlNode = {
            id: `avl-${nextUid++}`,
            value: val,
            height: 1,
            left: null,
            right: null,
          };
          assignToParent(created);
          steps.push({
            id: stepId++,
            payload: buildAvlPayload(
              root,
              { [created.id]: 'active' },
              {},
              {
                op: `insert(${val})`,
                height: h(root),
                nodes: countNodes(root),
              }
            ),
            highlights: { [created.id]: 'active' },
            activeLines: [23],
            explanation: `Insert ${val} (height = 1, bf = 0); unwind recursion checking balance factors.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
            soundEvent: { type: 'compare', valueNorm: normOf(val) },
          });
          return created;
        }

        comparisons++;
        if (val < node.value) {
          node.left = insertRec(
            node.left,
            (next) => {
              node.left = next;
            },
            depth + 1
          );
        } else if (val > node.value) {
          node.right = insertRec(
            node.right,
            (next) => {
              node.right = next;
            },
            depth + 1
          );
        } else {
          steps.push({
            id: stepId++,
            payload: buildAvlPayload(
              root,
              { [node.id]: 'pivot' },
              {},
              {
                op: `insert(${val})`,
                status: 'duplicate skipped',
              }
            ),
            highlights: { [node.id]: 'pivot' },
            activeLines: [24, 25],
            explanation: `${val} already exists in AVL tree.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
          });
          return node;
        }

        return rebalanceNode(node, assignToParent, depth);
      }

      root = insertRec(
        root,
        (next) => {
          root = next;
        },
        1
      );
    } else if (operation.op === 'search') {
      const val = operation.value;
      let curr: AvlNode | null = root;
      let depth = 1;
      let found: AvlNode | null = null;
      const edgeStates: Record<string, SemanticVizState> = {};

      while (curr) {
        comparisons++;
        if (curr.value === val) {
          found = curr;
          steps.push({
            id: stepId++,
            payload: buildAvlPayload(root, { [curr.id]: 'found' }, edgeStates, {
              search: val,
              result: 'found',
              depth,
            }),
            highlights: { [curr.id]: 'found' },
            activeLines: [2],
            explanation: `search(${val}): guaranteed O(log n) lookup matched ${val} at depth ${depth}.`,
            metrics: createMetricSnapshot({
              comparisons,
              swaps,
              recursionDepth: depth,
              steps: stepId,
            }),
            soundEvent: { type: 'found', valueNorm: normOf(val) },
          });
          break;
        }

        const goLeft: boolean = val < curr.value;
        steps.push({
          id: stepId++,
          payload: buildAvlPayload(root, { [curr.id]: 'compare' }, edgeStates, {
            search: val,
            at: curr.value,
          }),
          highlights: { [curr.id]: 'compare' },
          activeLines: [2],
          explanation: `${val} ${goLeft ? '<' : '>'} ${curr.value} — follow ${goLeft ? 'left' : 'right'} branch.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            recursionDepth: depth,
            steps: stepId,
          }),
          soundEvent: { type: 'compare', valueNorm: normOf(curr.value) },
        });
        const nextNode: AvlNode | null = goLeft ? curr.left : curr.right;
        if (nextNode) {
          edgeStates[`${curr.id}->${nextNode.id}`] = 'active';
        }
        curr = nextNode;
        depth++;
      }

      if (!found) {
        steps.push({
          id: stepId++,
          payload: buildAvlPayload(root, {}, edgeStates, { search: val, result: 'null' }),
          highlights: {},
          activeLines: [2],
          explanation: `search(${val}): reached null — key ${val} not present.`,
          metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        });
      }
    } else if (operation.op === 'delete') {
      const val = operation.value;

      function deleteRec(
        node: AvlNode | null,
        target: number,
        assignToParent: (next: AvlNode | null) => void,
        depth: number
      ): AvlNode | null {
        if (!node) return null;
        comparisons++;

        if (target < node.value) {
          node.left = deleteRec(
            node.left,
            target,
            (next) => {
              node.left = next;
            },
            depth + 1
          );
        } else if (target > node.value) {
          node.right = deleteRec(
            node.right,
            target,
            (next) => {
              node.right = next;
            },
            depth + 1
          );
        } else {
          if (!node.left || !node.right) {
            const replacement = node.left ?? node.right;
            assignToParent(replacement);
            swaps++;
            steps.push({
              id: stepId++,
              payload: buildAvlPayload(
                root,
                {},
                {},
                {
                  op: `delete(${target})`,
                  nodes: countNodes(root),
                }
              ),
              highlights: {},
              activeLines: [26],
              explanation: `Removed ${node.value}; unwinding ancestors to check AVL balance factors.`,
              metrics: createMetricSnapshot({
                comparisons,
                swaps,
                recursionDepth: depth,
                steps: stepId,
              }),
              soundEvent: { type: 'swap', valueNorm: normOf(target) },
            });
            return replacement;
          }

          let succ = node.right;
          while (succ.left) {
            comparisons++;
            succ = succ.left;
          }
          node.value = succ.value;
          swaps++;
          node.right = deleteRec(
            node.right,
            succ.value,
            (next) => {
              node.right = next;
            },
            depth + 1
          );
        }

        return rebalanceNode(
          node,
          (next) => {
            assignToParent(next);
          },
          depth
        );
      }

      root = deleteRec(
        root,
        val,
        (next) => {
          root = next;
        },
        1
      );
    } else if (operation.op === 'clear') {
      root = null;
      steps.push({
        id: stepId++,
        payload: buildAvlPayload(null, {}, {}, { height: 0, nodes: 0 }),
        highlights: {},
        activeLines: [1],
        explanation: 'clear(): reset AVL root = null.',
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      });
    }
  }

  return steps;
}

export const avlTreeDefinition: AlgorithmDefinition<AvlInput, GraphTreePayload> = {
  id: 'D07',
  slug: 'avl-tree',
  name: 'AVL Self-Balancing Tree',
  category: 'data-structures',
  subcategory: 'Trees & Priority Queues',
  source: 'added',
  stageType: 'graph-tree',
  summary:
    'Height-balanced BST maintaining |bf| ≤ 1 via animated LL, RR, LR, and RL structural rotations.',
  complexity: {
    timeBest: 'O(log n)',
    timeAverage: 'O(log n)',
    timeWorst: 'O(log n)',
    space: 'O(n)',
  },
  code: AVL_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'all-four-rotations',
      label: 'All 4 Rotations (LL, RR, RL, LR)',
      description:
        'Seven carefully ordered inserts (30,20,10,40,50,35,15) triggering every rotation case.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'ascending-balance',
      label: 'Ascending Keys (Self-Balancing)',
      description:
        'Sorted sequence 10..70 continuously rebalances via RR Left Rotations to O(log n) height.',
      data: {
        operations: [10, 20, 30, 40, 50, 60, 70].map((value) => ({ op: 'insert' as const, value })),
      },
    },
    {
      id: 'delete-rebalance',
      label: 'Deletion Rebalance Cascade',
      description: 'Removes leaf/branch nodes and restores |bf| <= 1 up to the root.',
      data: {
        operations: [
          { op: 'insert', value: 50 },
          { op: 'insert', value: 25 },
          { op: 'insert', value: 75 },
          { op: 'insert', value: 10 },
          { op: 'insert', value: 35 },
          { op: 'insert', value: 60 },
          { op: 'insert', value: 85 },
          { op: 'insert', value: 5 },
          { op: 'delete', value: 75 },
          { op: 'delete', value: 85 },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts empty so you can insert numbers and trigger AVL rotations live.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseAvlCustomInput,
  createRandomInput: (): AvlInput => {
    const unique = new Set<number>();
    while (unique.size < 7) {
      unique.add(Math.floor(Math.random() * 88) + 4);
    }
    return { operations: [...unique].map((value) => ({ op: 'insert', value })) };
  },
  interactiveOps: [
    {
      id: 'insert',
      label: 'insert(val)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'number (e.g. 25)',
      defaultValue: '25',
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
      id: 'clear',
      label: 'clear()',
      variant: 'destructive',
      apply: (current) => ({ operations: [...current.operations, { op: 'clear' }] }),
    },
  ],
  generateSteps: generateAvlSteps,
};
