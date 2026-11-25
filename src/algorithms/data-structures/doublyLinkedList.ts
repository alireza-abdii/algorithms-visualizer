import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  LinearStructureItem,
  LinearStructurePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type DoublyListOperation =
  | { op: 'insertHead'; value: number | string }
  | { op: 'insertTail'; value: number | string }
  | { op: 'insertAt'; index: number; value: number | string }
  | { op: 'deleteHead' }
  | { op: 'deleteTail' }
  | { op: 'delete'; value: number | string }
  | { op: 'traverseForward' }
  | { op: 'traverseBackward' }
  | { op: 'clear' };

export interface DoublyListInput {
  operations: readonly DoublyListOperation[];
}

const DOUBLY_LIST_CODE = [
  'class DoublyLinkedList {',
  '  constructor() { this.head = null; this.tail = null; this.size = 0; }',
  '  insertHead(val) {',
  '    const node = { val, prev: null, next: this.head };',
  '    if (this.head) this.head.prev = node; else this.tail = node;',
  '    this.head = node; this.size++;',
  '  }',
  '  insertTail(val) {',
  '    const node = { val, prev: this.tail, next: null };',
  '    if (this.tail) this.tail.next = node; else this.head = node;',
  '    this.tail = node; this.size++;',
  '  }',
  '  insertAt(idx, val) {',
  '    if (idx <= 0) return this.insertHead(val); if (idx >= this.size) return this.insertTail(val);',
  '    const curr = this.walkTo(idx); // starts from head or tail whichever is closer',
  '    const node = { val, prev: curr.prev, next: curr };',
  '    curr.prev.next = node; curr.prev = node; this.size++;',
  '  }',
  '  deleteTail() {',
  '    if (!this.tail) return null; const val = this.tail.val;',
  '    this.tail = this.tail.prev; if (this.tail) this.tail.next = null; else this.head = null;',
  '    this.size--; return val;',
  '  }',
  '  delete(val) {',
  '    for (let c = this.head; c; c = c.next) if (c.val === val) {',
  '      if (c.prev) c.prev.next = c.next; else this.head = c.next;',
  '      if (c.next) c.next.prev = c.prev; else this.tail = c.prev;',
  '      this.size--; return true;',
  '    } return false;',
  '  }',
  '  traverseBackward() {',
  '    for (let c = this.tail; c; c = c.prev) visit(c.val);',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: DoublyListInput = {
  operations: [
    { op: 'insertTail', value: 10 },
    { op: 'insertTail', value: 20 },
    { op: 'insertTail', value: 30 },
    { op: 'insertHead', value: 5 },
    { op: 'deleteTail' },
    { op: 'traverseBackward' },
  ],
};

function parseVal(raw: string): number | string {
  const num = Number(raw);
  return Number.isFinite(num) ? num : raw;
}

function parseIdxAndVal(raw: string): { index: number; value: number | string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes(':')) {
    const [idxRaw, valRaw] = trimmed.split(':').map((p) => p.trim());
    const idx = Number(idxRaw);
    if (!Number.isInteger(idx) || !valRaw) return null;
    return { index: Math.max(0, idx), value: parseVal(valRaw) };
  }
  return { index: 1, value: parseVal(trimmed) };
}

export function parseDoublyListCustomInput(raw: string): DoublyListInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 24) {
    return null;
  }

  const operations: DoublyListOperation[] = [];
  for (const token of tokens) {
    const headMatch = /^(?:insertHead|prepend)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (headMatch?.[1]) {
      operations.push({ op: 'insertHead', value: parseVal(headMatch[1]) });
      continue;
    }
    const tailMatch = /^(?:insertTail|append|push)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (tailMatch?.[1]) {
      operations.push({ op: 'insertTail', value: parseVal(tailMatch[1]) });
      continue;
    }
    const atMatch = /^insertAt\s*\(?\s*(\d+)\s*[:\s]\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (atMatch?.[1] && atMatch[2]) {
      operations.push({ op: 'insertAt', index: Number(atMatch[1]), value: parseVal(atMatch[2]) });
      continue;
    }
    const delMatch = /^(?:delete|remove)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (delMatch?.[1]) {
      operations.push({ op: 'delete', value: parseVal(delMatch[1]) });
      continue;
    }

    const lower = token.toLowerCase().replace(/[()]/g, '');
    if (lower === 'deletehead' || lower === 'shift') {
      operations.push({ op: 'deleteHead' });
      continue;
    }
    if (lower === 'deletetail' || lower === 'pop') {
      operations.push({ op: 'deleteTail' });
      continue;
    }
    if (lower === 'traverseforward' || lower === 'forward') {
      operations.push({ op: 'traverseForward' });
      continue;
    }
    if (lower === 'traversebackward' || lower === 'backward' || lower === 'reverse') {
      operations.push({ op: 'traverseBackward' });
      continue;
    }
    if (lower === 'clear') {
      operations.push({ op: 'clear' });
      continue;
    }

    operations.push({ op: 'insertTail', value: parseVal(token) });
  }

  return { operations };
}

export function generateDoublyListSteps(
  input: DoublyListInput
): readonly VisualizationStep<LinearStructurePayload>[] {
  const steps: VisualizationStep<LinearStructurePayload>[] = [];
  let nodes: { id: string; value: number | string }[] = [];
  let nextUid = 0;
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const buildPayload = (
    stateOverrides: Record<number, SemanticVizState> = {},
    operationResult?: string
  ): LinearStructurePayload => {
    const items: LinearStructureItem[] = nodes.map((node, idx) => {
      const prevNode = nodes[idx - 1];
      const nextNode = nodes[idx + 1];
      return {
        id: node.id,
        value: node.value,
        prevLabel: prevNode ? String(prevNode.value) : 'NULL',
        nextLabel: nextNode ? String(nextNode.value) : 'NULL',
        state: stateOverrides[idx] ?? 'default',
      };
    });

    const head = nodes[0];
    const tail = nodes[nodes.length - 1];
    return {
      kind: 'linear-structure',
      structure: 'doubly-linked-list',
      items,
      headLabel: head ? `head = ${String(head.value)}` : 'head = NULL',
      tailLabel: tail ? `tail = ${String(tail.value)}` : 'tail = NULL',
      ...(operationResult ? { operationResult } : {}),
    };
  };

  steps.push({
    id: stepId++,
    payload: buildPayload(),
    highlights: {},
    activeLines: [1, 2],
    explanation: 'Initialize empty Doubly Linked List: head = NULL, tail = NULL, size = 0.',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'insertHead') {
      const node = { id: `dll-${nextUid++}`, value: operation.value };
      nodes = [node, ...nodes];
      arrayAccesses++;
      steps.push({
        id: stepId++,
        payload: buildPayload({ 0: 'active' }, `inserted head ${String(operation.value)}`),
        highlights: { 0: 'active' },
        activeLines: [3, 4, 5, 6],
        explanation: `insertHead(${String(operation.value)}): wire node.next = oldHead, oldHead.prev = node, update head in O(1).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: 0.7 },
      });
    } else if (operation.op === 'insertTail') {
      const node = { id: `dll-${nextUid++}`, value: operation.value };
      nodes = [...nodes, node];
      const tailIdx = nodes.length - 1;
      arrayAccesses++;
      steps.push({
        id: stepId++,
        payload: buildPayload(
          { [tailIdx]: 'active' },
          `appended tail ${String(operation.value)}`
        ),
        highlights: { [tailIdx]: 'active' },
        activeLines: [8, 9, 10, 11],
        explanation: `insertTail(${String(operation.value)}): wire node.prev = oldTail, oldTail.next = node, update tail in O(1).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: 0.55 },
      });
    } else if (operation.op === 'insertAt') {
      const idx = Math.max(0, Math.min(operation.index, nodes.length));
      if (idx === 0) {
        const node = { id: `dll-${nextUid++}`, value: operation.value };
        nodes = [node, ...nodes];
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: buildPayload({ 0: 'active' }, `insertAt(0, ${String(operation.value)})`),
          highlights: { 0: 'active' },
          activeLines: [14],
          explanation: `insertAt(0): delegates to O(1) insertHead(${String(operation.value)}).`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'swap', valueNorm: 0.7 },
        });
      } else if (idx === nodes.length) {
        const node = { id: `dll-${nextUid++}`, value: operation.value };
        nodes = [...nodes, node];
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [nodes.length - 1]: 'active' },
            `insertAt(${idx}, ${String(operation.value)})`
          ),
          highlights: { [nodes.length - 1]: 'active' },
          activeLines: [14],
          explanation: `insertAt(${idx}): at tail boundary — delegates to O(1) insertTail(${String(operation.value)}).`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'swap', valueNorm: 0.55 },
        });
      } else {
        const fromTail = idx > Math.floor(nodes.length / 2);
        if (fromTail) {
          for (let w = nodes.length - 1; w >= idx; w--) {
            arrayAccesses++;
            steps.push({
              id: stepId++,
              payload: buildPayload({ [w]: 'pivot' }, `reverse walk ← [${w}]`),
              highlights: { [w]: 'pivot' },
              activeLines: [15],
              explanation: `idx (${idx}) > size/2: walk backward via .prev from tail to [${w}] (${String(nodes[w]?.value ?? '')}).`,
              metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
              soundEvent: { type: 'compare', valueNorm: (w + 1) / Math.max(1, nodes.length) },
            });
          }
        } else {
          for (let w = 0; w <= idx; w++) {
            arrayAccesses++;
            steps.push({
              id: stepId++,
              payload: buildPayload({ [w]: 'compare' }, `forward walk → [${w}]`),
              highlights: { [w]: 'compare' },
              activeLines: [15],
              explanation: `idx (${idx}) <= size/2: walk forward via .next from head to [${w}] (${String(nodes[w]?.value ?? '')}).`,
              metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
              soundEvent: { type: 'compare', valueNorm: (w + 1) / Math.max(1, nodes.length) },
            });
          }
        }

        const node = { id: `dll-${nextUid++}`, value: operation.value };
        nodes = [...nodes.slice(0, idx), node, ...nodes.slice(idx)];
        arrayAccesses++;

        steps.push({
          id: stepId++,
          payload: buildPayload({ [idx]: 'found' }, `spliced ${String(operation.value)} @ [${idx}]`),
          highlights: { [idx]: 'found' },
          activeLines: [16, 17],
          explanation: `Splice node (${String(operation.value)}) at [${idx}]: update all 4 links (node.prev, node.next, curr.prev.next, curr.prev).`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: 0.9 },
        });
      }
    } else if (operation.op === 'deleteHead') {
      if (nodes.length === 0) {
        steps.push({
          id: stepId++,
          payload: buildPayload({}, 'deleteHead() → null'),
          highlights: {},
          activeLines: [2],
          explanation: 'deleteHead(): list is empty (head = NULL).',
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      } else {
        const removedVal = nodes[0]?.value ?? '';
        nodes = nodes.slice(1);
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: buildPayload(
            nodes.length > 0 ? { 0: 'active' } : {},
            `deleted head ${String(removedVal)}`
          ),
          highlights: nodes.length > 0 ? { 0: 'active' } : {},
          activeLines: [26, 27],
          explanation: `deleteHead(): advance head = head.next, set head.prev = NULL in O(1); removed ${String(removedVal)}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: 0.35 },
        });
      }
    } else if (operation.op === 'deleteTail') {
      if (nodes.length === 0) {
        steps.push({
          id: stepId++,
          payload: buildPayload({}, 'deleteTail() → null'),
          highlights: {},
          activeLines: [20],
          explanation: 'deleteTail(): list is empty (tail = NULL).',
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      } else {
        const removedVal = nodes[nodes.length - 1]?.value ?? '';
        nodes = nodes.slice(0, -1);
        arrayAccesses++;
        const tailIdx = nodes.length - 1;
        steps.push({
          id: stepId++,
          payload: buildPayload(
            tailIdx >= 0 ? { [tailIdx]: 'active' } : {},
            `O(1) deleted tail ${String(removedVal)}`
          ),
          highlights: tailIdx >= 0 ? { [tailIdx]: 'active' } : {},
          activeLines: [20, 21, 22],
          explanation: `deleteTail(): use tail.prev directly in O(1) (impossible in singly lists!) to unlink ${String(removedVal)}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: 0.45 },
        });
      }
    } else if (operation.op === 'delete') {
      let deleted = false;
      for (let i = 0; i < nodes.length; i++) {
        comparisons++;
        arrayAccesses++;
        if (nodes[i]?.value === operation.value) {
          steps.push({
            id: stepId++,
            payload: buildPayload({ [i]: 'swap' }, `rewiring around [${i}]`),
            highlights: { [i]: 'swap' },
            activeLines: [26, 27, 28],
            explanation: `delete(${String(operation.value)}): found at [${i}] — bridge c.prev.next = c.next and c.next.prev = c.prev.`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'swap', valueNorm: 0.45 },
          });
          nodes = [...nodes.slice(0, i), ...nodes.slice(i + 1)];
          deleted = true;
          break;
        } else {
          steps.push({
            id: stepId++,
            payload: buildPayload({ [i]: 'compare' }, `scan [${i}] ≠ ${String(operation.value)}`),
            highlights: { [i]: 'compare' },
            activeLines: [25],
            explanation: `delete(${String(operation.value)}): node [${i}] (${String(nodes[i]?.value ?? '')}) does not match.`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          });
        }
      }

      steps.push({
        id: stepId++,
        payload: buildPayload(
          {},
          deleted ? `deleted ${String(operation.value)}` : `not found (${String(operation.value)})`
        ),
        highlights: {},
        activeLines: deleted ? [28] : [29],
        explanation: deleted
          ? `Node unlinked cleanly; size is now ${nodes.length}.`
          : `delete(${String(operation.value)}): reached NULL — return false.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    } else if (operation.op === 'traverseForward') {
      const visited: string[] = [];
      for (let i = 0; i < nodes.length; i++) {
        arrayAccesses++;
        visited.push(String(nodes[i]?.value ?? ''));
        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [i]: 'active' },
            `forward: ${visited.join(' → ')}`
          ),
          highlights: { [i]: 'active' },
          activeLines: [25],
          explanation: `Forward traversal (.next): visit node [${i}] = ${String(nodes[i]?.value ?? '')}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: (i + 1) / Math.max(1, nodes.length) },
        });
      }
    } else if (operation.op === 'traverseBackward') {
      const visited: string[] = [];
      for (let i = nodes.length - 1; i >= 0; i--) {
        arrayAccesses++;
        visited.push(String(nodes[i]?.value ?? ''));
        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [i]: 'pivot' },
            `backward: ${visited.join(' ← ')}`
          ),
          highlights: { [i]: 'pivot' },
          activeLines: [32],
          explanation: `Backward traversal (.prev): step backward from tail to node [${i}] = ${String(nodes[i]?.value ?? '')}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: 'found',
            valueNorm: (nodes.length - i) / Math.max(1, nodes.length),
          },
        });
      }
    } else if (operation.op === 'clear') {
      nodes = [];
      steps.push({
        id: stepId++,
        payload: buildPayload({}, 'cleared (head = tail = NULL)'),
        highlights: {},
        activeLines: [2],
        explanation: 'clear(): reset head = NULL, tail = NULL, size = 0.',
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    }
  }

  return steps;
}

export const doublyLinkedListDefinition: AlgorithmDefinition<
  DoublyListInput,
  LinearStructurePayload
> = {
  id: 'D05',
  slug: 'doubly-linked-list',
  name: 'Doubly Linked List',
  category: 'data-structures',
  subcategory: 'Pointer Structures',
  source: 'added',
  stageType: 'linear-structure',
  summary:
    'Bidirectional node chain with prev and next pointers enabling two-way traversal and O(1) end edits.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: DOUBLY_LIST_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'bidirectional-flow',
      label: 'O(1) Ends & Reverse Walk',
      description: 'Demonstrates head/tail O(1) edits and tail-to-head .prev traversal.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'midpoint-splice',
      label: 'Smart Bi-Walk Splice',
      description: 'Chooses tail.prev traversal automatically when insertAt index > size / 2.',
      data: {
        operations: [
          { op: 'insertTail', value: 12 },
          { op: 'insertTail', value: 24 },
          { op: 'insertTail', value: 36 },
          { op: 'insertTail', value: 48 },
          { op: 'insertAt', index: 3, value: 99 },
          { op: 'delete', value: 24 },
        ],
      },
    },
    {
      id: 'deque-mirror',
      label: 'Double-Ended Deque Flow',
      description: 'Alternates front and rear insertions and removals.',
      data: {
        operations: [
          { op: 'insertHead', value: 15 },
          { op: 'insertTail', value: 30 },
          { op: 'insertHead', value: 5 },
          { op: 'insertTail', value: 45 },
          { op: 'deleteHead' },
          { op: 'deleteTail' },
          { op: 'traverseForward' },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts empty for manual doubly-linked operations.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseDoublyListCustomInput,
  createRandomInput: (): DoublyListInput => {
    const vals = Array.from({ length: 4 }, () => Math.floor(Math.random() * 88) + 4);
    const ops: DoublyListOperation[] = vals.map((value) => ({ op: 'insertTail', value }));
    ops.push({ op: 'traverseBackward' });
    return { operations: ops };
  },
  interactiveOps: [
    {
      id: 'insertHead',
      label: 'insertHead(val)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'val or idx:val (e.g. 42)',
      defaultValue: '42',
      apply: (current, rawValue) => {
        const parsed = parseIdxAndVal(rawValue);
        if (!parsed) return null;
        return {
          operations: [...current.operations, { op: 'insertHead', value: parsed.value }],
        };
      },
    },
    {
      id: 'insertTail',
      label: 'insertTail(val)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const parsed = parseIdxAndVal(rawValue);
        if (!parsed) return null;
        return {
          operations: [...current.operations, { op: 'insertTail', value: parsed.value }],
        };
      },
    },
    {
      id: 'insertAt',
      label: 'insertAt(idx:val)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const parsed = parseIdxAndVal(rawValue);
        if (!parsed) return null;
        return {
          operations: [
            ...current.operations,
            { op: 'insertAt', index: parsed.index, value: parsed.value },
          ],
        };
      },
    },
    {
      id: 'deleteHead',
      label: 'deleteHead()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'deleteHead' }],
      }),
    },
    {
      id: 'deleteTail',
      label: 'deleteTail()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'deleteTail' }],
      }),
    },
    {
      id: 'delete',
      label: 'delete(val)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const parsed = parseIdxAndVal(rawValue);
        if (!parsed) return null;
        return {
          operations: [...current.operations, { op: 'delete', value: parsed.value }],
        };
      },
    },
    {
      id: 'traverseForward',
      label: 'forward()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'traverseForward' }],
      }),
    },
    {
      id: 'traverseBackward',
      label: 'backward()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'traverseBackward' }],
      }),
    },
    {
      id: 'clear',
      label: 'clear()',
      variant: 'destructive',
      apply: (current) => ({
        operations: [...current.operations, { op: 'clear' }],
      }),
    },
  ],
  generateSteps: generateDoublyListSteps,
};
