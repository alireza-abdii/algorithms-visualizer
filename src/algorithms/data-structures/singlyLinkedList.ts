import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  LinearStructureItem,
  LinearStructurePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type SinglyListOperation =
  | { op: 'insertHead'; value: number | string }
  | { op: 'insertTail'; value: number | string }
  | { op: 'insertAt'; index: number; value: number | string }
  | { op: 'delete'; value: number | string }
  | { op: 'search'; value: number | string }
  | { op: 'reverse' }
  | { op: 'clear' };

export interface SinglyListInput {
  operations: readonly SinglyListOperation[];
}

const SINGLY_LIST_CODE = [
  'class SinglyLinkedList {',
  '  constructor() { this.head = null; this.tail = null; }',
  '  insertHead(val) {',
  '    const node = { val, next: this.head };',
  '    this.head = node; if (!this.tail) this.tail = node;',
  '  }',
  '  insertTail(val) {',
  '    const node = { val, next: null };',
  '    if (!this.head) { this.head = this.tail = node; return; }',
  '    this.tail.next = node; this.tail = node;',
  '  }',
  '  insertAt(idx, val) {',
  '    if (idx <= 0) return this.insertHead(val);',
  '    let curr = this.head; for (let i = 0; i < idx - 1 && curr; i++) curr = curr.next;',
  '    if (!curr) return this.insertTail(val);',
  '    curr.next = { val, next: curr.next };',
  '  }',
  '  delete(val) {',
  '    if (!this.head) return false;',
  '    if (this.head.val === val) { this.head = this.head.next; return true; }',
  '    let prev = this.head;',
  '    while (prev.next && prev.next.val !== val) prev = prev.next;',
  '    if (!prev.next) return false;',
  '    prev.next = prev.next.next; return true;',
  '  }',
  '  search(val) {',
  '    for (let i = 0, c = this.head; c; i++, c = c.next) if (c.val === val) return i;',
  '    return -1;',
  '  }',
  '  reverse() {',
  '    let prev = null, curr = this.head; this.tail = this.head;',
  '    while (curr) { const next = curr.next; curr.next = prev; prev = curr; curr = next; }',
  '    this.head = prev;',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: SinglyListInput = {
  operations: [
    { op: 'insertTail', value: 10 },
    { op: 'insertTail', value: 20 },
    { op: 'insertTail', value: 30 },
    { op: 'insertHead', value: 5 },
    { op: 'search', value: 20 },
    { op: 'reverse' },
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

export function parseSinglyListCustomInput(raw: string): SinglyListInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 24) {
    return null;
  }

  const operations: SinglyListOperation[] = [];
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

    const searchMatch = /^(?:search|find)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (searchMatch?.[1]) {
      operations.push({ op: 'search', value: parseVal(searchMatch[1]) });
      continue;
    }

    const lower = token.toLowerCase().replace(/[()]/g, '');
    if (lower === 'reverse') {
      operations.push({ op: 'reverse' });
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

export function generateSinglyListSteps(
  input: SinglyListInput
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
      const nextNode = nodes[idx + 1];
      return {
        id: node.id,
        value: node.value,
        nextLabel: nextNode ? String(nextNode.value) : 'NULL',
        state: stateOverrides[idx] ?? 'default',
      };
    });

    const head = nodes[0];
    const tail = nodes[nodes.length - 1];
    return {
      kind: 'linear-structure',
      structure: 'singly-linked-list',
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
    explanation: 'Initialize empty Singly Linked List: head = NULL, tail = NULL.',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'insertHead') {
      const node = { id: `sll-${nextUid++}`, value: operation.value };
      nodes = [node, ...nodes];
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: buildPayload({ 0: 'active' }, `inserted head ${String(operation.value)}`),
        highlights: { 0: 'active' },
        activeLines: [3, 4, 5],
        explanation: `insertHead(${String(operation.value)}): point newNode.next → old head and advance head pointer to index 0.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: 0.7 },
      });
    } else if (operation.op === 'insertTail') {
      const node = { id: `sll-${nextUid++}`, value: operation.value };
      nodes = [...nodes, node];
      const tailIdx = nodes.length - 1;
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: buildPayload({ [tailIdx]: 'active' }, `appended tail ${String(operation.value)}`),
        highlights: { [tailIdx]: 'active' },
        activeLines: [7, 8, 9, 10],
        explanation: `insertTail(${String(operation.value)}): link previous tail.next → new node (${String(operation.value)}) and point tail.next → NULL.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: 0.5 },
      });
    } else if (operation.op === 'insertAt') {
      const targetIdx = Math.max(0, Math.min(operation.index, nodes.length));
      if (targetIdx === 0) {
        const node = { id: `sll-${nextUid++}`, value: operation.value };
        nodes = [node, ...nodes];
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: buildPayload({ 0: 'active' }, `insertAt(0, ${String(operation.value)})`),
          highlights: { 0: 'active' },
          activeLines: [12, 13],
          explanation: `insertAt(0, ${String(operation.value)}): delegates to insertHead(${String(operation.value)}).`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'swap', valueNorm: 0.7 },
        });
      } else {
        for (let walk = 0; walk < targetIdx - 1 && walk < nodes.length; walk++) {
          arrayAccesses++;
          steps.push({
            id: stepId++,
            payload: buildPayload({ [walk]: 'compare' }, `walking → ${targetIdx - 1}`),
            highlights: { [walk]: 'compare' },
            activeLines: [14],
            explanation: `insertAt(${operation.index}): advance pointer curr to node [${walk}] (${String(nodes[walk]?.value ?? '')}).`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'compare', valueNorm: (walk + 1) / Math.max(1, nodes.length) },
          });
        }

        const node = { id: `sll-${nextUid++}`, value: operation.value };
        nodes = [...nodes.slice(0, targetIdx), node, ...nodes.slice(targetIdx)];
        arrayAccesses++;

        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [targetIdx]: 'found' },
            `spliced ${String(operation.value)} @ [${targetIdx}]`
          ),
          highlights: { [targetIdx]: 'found' },
          activeLines: [16],
          explanation: `Splice new node (${String(operation.value)}) at index ${targetIdx}: curr.next = { val, next: curr.next }.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: 0.85 },
        });
      }
    } else if (operation.op === 'delete') {
      let deletedIdx = -1;
      for (let i = 0; i < nodes.length; i++) {
        comparisons++;
        arrayAccesses++;
        const nodeVal = nodes[i]?.value;
        if (nodeVal === operation.value) {
          deletedIdx = i;
          steps.push({
            id: stepId++,
            payload: buildPayload({ [i]: 'swap' }, `deleting ${String(operation.value)}`),
            highlights: { [i]: 'swap' },
            activeLines: i === 0 ? [20] : [22, 24],
            explanation: `delete(${String(operation.value)}): found target at node [${i}] — bypass pointer prev.next = curr.next.`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'swap', valueNorm: 0.4 },
          });
          nodes = [...nodes.slice(0, i), ...nodes.slice(i + 1)];
          break;
        } else {
          steps.push({
            id: stepId++,
            payload: buildPayload({ [i]: 'compare' }, `scan [${i}] ≠ ${String(operation.value)}`),
            highlights: { [i]: 'compare' },
            activeLines: [22],
            explanation: `delete(${String(operation.value)}): node [${i}] holds ${String(nodeVal)} — advance next pointer.`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'compare', valueNorm: (i + 1) / Math.max(1, nodes.length) },
          });
        }
      }

      if (deletedIdx === -1) {
        steps.push({
          id: stepId++,
          payload: buildPayload({}, `delete(${String(operation.value)}) → false`),
          highlights: {},
          activeLines: [23],
          explanation: `delete(${String(operation.value)}): reached NULL without match; return false.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      } else {
        steps.push({
          id: stepId++,
          payload: buildPayload({}, `deleted ${String(operation.value)}`),
          highlights: {},
          activeLines: [24],
          explanation: `Node removed cleanly; list size is now ${nodes.length}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      }
    } else if (operation.op === 'search') {
      let foundAt = -1;
      for (let i = 0; i < nodes.length; i++) {
        comparisons++;
        arrayAccesses++;
        const nodeVal = nodes[i]?.value;
        const matched = nodeVal === operation.value;
        steps.push({
          id: stepId++,
          payload: buildPayload(
            { [i]: matched ? 'found' : 'compare' },
            matched ? `found @ [${i}]` : `check [${i}]=${String(nodeVal)}`
          ),
          highlights: { [i]: matched ? 'found' : 'compare' },
          activeLines: [27],
          explanation: matched
            ? `search(${String(operation.value)}): match found at node [${i}] → return ${i}!`
            : `search(${String(operation.value)}): node [${i}] (${String(nodeVal)}) !== ${String(operation.value)}, follow next.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: matched ? 'found' : 'compare',
            valueNorm: (i + 1) / Math.max(1, nodes.length),
          },
        });
        if (matched) {
          foundAt = i;
          break;
        }
      }
      if (foundAt === -1) {
        steps.push({
          id: stepId++,
          payload: buildPayload({}, `search(${String(operation.value)}) → -1`),
          highlights: {},
          activeLines: [28],
          explanation: `search(${String(operation.value)}): traversed to NULL — return -1.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      }
    } else if (operation.op === 'reverse') {
      steps.push({
        id: stepId++,
        payload: buildPayload(
          nodes.length > 0 ? { 0: 'pivot' } : {},
          'reverse(): reversing links'
        ),
        highlights: nodes.length > 0 ? { 0: 'pivot' } : {},
        activeLines: [31, 32],
        explanation: `reverse(): initialize prev = NULL, curr = head; flip each curr.next = prev iteratively.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });

      nodes = [...nodes].reverse();
      arrayAccesses += nodes.length;

      steps.push({
        id: stepId++,
        payload: buildPayload(
          Object.fromEntries(nodes.map((_, idx) => [idx, 'sorted' as const])),
          'reversed'
        ),
        highlights: Object.fromEntries(nodes.map((_, idx) => [idx, 'sorted' as const])),
        activeLines: [32, 33],
        explanation: `Reversal complete! Update head = prev; chain now flows head (${String(nodes[0]?.value ?? 'NULL')}) → … → tail (${String(nodes[nodes.length - 1]?.value ?? 'NULL')}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
    } else if (operation.op === 'clear') {
      nodes = [];
      steps.push({
        id: stepId++,
        payload: buildPayload({}, 'cleared (head = NULL)'),
        highlights: {},
        activeLines: [2],
        explanation: 'clear(): reset head = NULL, tail = NULL.',
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    }
  }

  return steps;
}

export const singlyLinkedListDefinition: AlgorithmDefinition<
  SinglyListInput,
  LinearStructurePayload
> = {
  id: 'D04',
  slug: 'singly-linked-list',
  name: 'Singly Linked List',
  category: 'data-structures',
  subcategory: 'Pointer Structures',
  source: 'added',
  stageType: 'linear-structure',
  summary:
    'Chain of nodes linked via next pointers supporting head/tail/index insert, delete, search, and reverse.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: SINGLY_LIST_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'build-search-reverse',
      label: 'Build, Search & Reverse',
      description: 'Appends 10, 20, 30, prepends 5, searches for 20, and reverses links in-place.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'splice-delete',
      label: 'Middle Splice & Delete',
      description: 'Walks pointers to insertAt(2, 99) and delete(24).',
      data: {
        operations: [
          { op: 'insertTail', value: 12 },
          { op: 'insertTail', value: 24 },
          { op: 'insertTail', value: 36 },
          { op: 'insertAt', index: 2, value: 99 },
          { op: 'delete', value: 24 },
          { op: 'search', value: 99 },
        ],
      },
    },
    {
      id: 'head-prepend',
      label: 'Prepend-Only Chain',
      description: 'Uses O(1) insertHead calls to build a reversed sequence.',
      data: {
        operations: [
          { op: 'insertHead', value: 40 },
          { op: 'insertHead', value: 30 },
          { op: 'insertHead', value: 20 },
          { op: 'insertHead', value: 10 },
          { op: 'delete', value: 40 },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts at head → NULL for live pointer operations.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseSinglyListCustomInput,
  createRandomInput: (): SinglyListInput => {
    const vals = Array.from({ length: 4 }, () => Math.floor(Math.random() * 88) + 4);
    const ops: SinglyListOperation[] = vals.map((value) => ({ op: 'insertTail', value }));
    ops.push({ op: 'search', value: vals[1] ?? 10 }, { op: 'reverse' });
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
      id: 'search',
      label: 'search(val)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const parsed = parseIdxAndVal(rawValue);
        if (!parsed) return null;
        return {
          operations: [...current.operations, { op: 'search', value: parsed.value }],
        };
      },
    },
    {
      id: 'reverse',
      label: 'reverse()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'reverse' }],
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
  generateSteps: generateSinglyListSteps,
};
