import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  LinearStructureItem,
  LinearStructurePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type QueueOperation =
  | { op: 'enqueue'; value: number | string }
  | { op: 'dequeue' }
  | { op: 'front' }
  | { op: 'isEmpty' }
  | { op: 'size' }
  | { op: 'clear' };

export interface QueueInput {
  operations: readonly QueueOperation[];
}

const QUEUE_CODE = [
  'class Queue {',
  '  constructor() { this.items = []; }',
  '',
  '  enqueue(el) {',
  '    this.items.push(el);',
  '  }',
  '',
  '  dequeue() {',
  '    if (this.isEmpty()) throw new Error("Queue is empty!");',
  '    return this.items.shift();',
  '  }',
  '',
  '  front() {',
  '    if (this.isEmpty()) throw new Error("Queue is empty!");',
  '    return this.items[0];',
  '  }',
  '',
  '  isEmpty() { return this.items.length === 0; }',
  '  size()    { return this.items.length; }',
  '  clear()   { this.items = []; }',
  '}',
].join('\n');

const DEFAULT_INPUT: QueueInput = {
  operations: [
    { op: 'enqueue', value: 10 },
    { op: 'enqueue', value: 20 },
    { op: 'enqueue', value: 30 },
    { op: 'front' },
    { op: 'dequeue' },
    { op: 'size' },
    { op: 'isEmpty' },
    { op: 'clear' },
    { op: 'isEmpty' },
  ],
};

function parseOperationToken(token: string): QueueOperation | null {
  const trimmed = token.trim();
  if (!trimmed) {
    return null;
  }

  const enqueueMatch = /^(?:enqueue|push|add)\s*\(?\s*([^)\s,]+)\s*\)?$/i.exec(trimmed);
  if (enqueueMatch && enqueueMatch[1] !== undefined) {
    const rawVal = enqueueMatch[1];
    const num = Number(rawVal);
    return { op: 'enqueue', value: Number.isFinite(num) ? num : rawVal };
  }

  const lower = trimmed.toLowerCase().replace(/[()]/g, '');
  if (lower === 'dequeue' || lower === 'pop' || lower === 'shift') return { op: 'dequeue' };
  if (lower === 'front' || lower === 'peek') return { op: 'front' };
  if (lower === 'isempty' || lower === 'empty') return { op: 'isEmpty' };
  if (lower === 'size') return { op: 'size' };
  if (lower === 'clear') return { op: 'clear' };

  const num = Number(trimmed);
  if (Number.isFinite(num)) {
    return { op: 'enqueue', value: num };
  }

  return { op: 'enqueue', value: trimmed };
}

export function parseQueueCustomInput(raw: string): QueueInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 24) {
    return null;
  }

  const operations: QueueOperation[] = [];
  for (const token of tokens) {
    const parsed = parseOperationToken(token);
    if (!parsed) {
      return null;
    }
    operations.push(parsed);
  }

  return { operations };
}

export function generateQueueSteps(
  input: QueueInput
): readonly VisualizationStep<LinearStructurePayload>[] {
  const steps: VisualizationStep<LinearStructurePayload>[] = [];
  let items: LinearStructureItem[] = [];
  let nextUid = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const endpointLabels = () => ({
    headLabel: items.length > 0 ? `front = ${String(items[0]?.value ?? '')}` : 'front: empty',
    tailLabel:
      items.length > 0
        ? `rear = ${String(items[items.length - 1]?.value ?? '')}`
        : 'rear: empty',
  });

  const snapshotItems = (
    overrideIndex?: number,
    overrideState?: SemanticVizState,
    markAllState?: SemanticVizState
  ): LinearStructureItem[] =>
    items.map((item, idx) => ({
      ...item,
      state:
        markAllState ??
        (overrideState && idx === overrideIndex ? overrideState : 'default'),
    }));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'linear-structure',
      structure: 'queue',
      items: [],
      ...endpointLabels(),
    },
    highlights: {},
    activeLines: [1, 2],
    explanation: 'Construct empty Queue: items = [] (FIFO conveyor initialized).',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'enqueue') {
      const uid = `que-${nextUid++}`;
      items = [...items, { id: uid, value: operation.value }];
      arrayAccesses++;
      const rearIdx = items.length - 1;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'queue',
          items: snapshotItems(rearIdx, 'active'),
          ...endpointLabels(),
          operationResult: `enqueued ${String(operation.value)}`,
        },
        highlights: { [rearIdx]: 'active' },
        activeLines: [4, 5],
        explanation: `enqueue(${String(operation.value)}): append ${String(operation.value)} at REAR index ${rearIdx} (size → ${items.length}).`,
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: Math.min(1, items.length / 8) },
      });
    } else if (operation.op === 'dequeue') {
      if (items.length === 0) {
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'queue',
            items: [],
            ...endpointLabels(),
            operationResult: 'Error: Queue is empty!',
          },
          highlights: {},
          activeLines: [8, 9],
          explanation: 'dequeue(): isEmpty() is true — guarded underflow throws "Queue is empty!".',
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.2 },
        });
      } else {
        const frontItem = items[0];
        const removedVal = frontItem?.value ?? '';
        items = items.slice(1);
        arrayAccesses++;

        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'queue',
            items: snapshotItems(items.length > 0 ? 0 : undefined, 'compare'),
            ...endpointLabels(),
            operationResult: `dequeued ${String(removedVal)}`,
          },
          highlights: items.length > 0 ? { 0: 'compare' } : {},
          activeLines: [8, 10],
          explanation: `dequeue(): shift out FRONT element ${String(removedVal)} (remaining size = ${items.length}).`,
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: Math.min(1, (items.length + 1) / 8) },
        });
      }
    } else if (operation.op === 'front') {
      if (items.length === 0) {
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'queue',
            items: [],
            ...endpointLabels(),
            operationResult: 'Error: Queue is empty!',
          },
          highlights: {},
          activeLines: [13, 14],
          explanation: 'front(): queue is empty — guarded underflow throws "Queue is empty!".',
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
        });
      } else {
        const frontItem = items[0];
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'queue',
            items: snapshotItems(0, 'found'),
            ...endpointLabels(),
            operationResult: `${String(frontItem?.value ?? '')}`,
          },
          highlights: { 0: 'found' },
          activeLines: [13, 15],
          explanation: `front(): inspect oldest element items[0] = ${String(frontItem?.value ?? '')} without removing it.`,
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: Math.min(1, items.length / 8) },
        });
      }
    } else if (operation.op === 'isEmpty') {
      const empty = items.length === 0;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'queue',
          items: snapshotItems(undefined, undefined, empty ? undefined : 'sorted'),
          ...endpointLabels(),
          operationResult: `isEmpty() → ${empty}`,
        },
        highlights: {},
        activeLines: [18],
        explanation: `isEmpty(): this.items.length === 0 returns ${empty}.`,
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
      });
    } else if (operation.op === 'size') {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'queue',
          items: snapshotItems(undefined, undefined, 'active'),
          ...endpointLabels(),
          operationResult: `size() → ${items.length}`,
        },
        highlights: {},
        activeLines: [19],
        explanation: `size(): queue currently holds ${items.length} element${items.length === 1 ? '' : 's'}.`,
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
      });
    } else if (operation.op === 'clear') {
      items = [];
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'queue',
          items: [],
          ...endpointLabels(),
          operationResult: 'cleared []',
        },
        highlights: {},
        activeLines: [20],
        explanation: 'clear(): reset this.items = [] — queue conveyor emptied.',
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 0.3 },
      });
    }
  }

  return steps;
}

function appendOp(current: QueueInput, op: QueueOperation): QueueInput {
  return {
    operations: [...current.operations, op],
  };
}

export const queueDefinition: AlgorithmDefinition<QueueInput, LinearStructurePayload> = {
  id: 'D02',
  slug: 'queue',
  name: 'Queue (FIFO)',
  category: 'data-structures',
  subcategory: 'Linear Containers',
  source: 'repo',
  repoPath: 'Data-structure/Queue.js',
  stageType: 'linear-structure',
  summary:
    'First-In, First-Out conveyor supporting enqueue, dequeue, front, isEmpty, size, and clear.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(1)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: QUEUE_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-script',
      label: 'Repo Script (Queue.js)',
      description: 'Runs enqueue(10), enqueue(20), enqueue(30), front, dequeue, size, isEmpty, clear, isEmpty.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'conveyor-flow',
      label: 'FIFO Conveyor Stream',
      description: 'Interleaves enqueue and dequeue calls to showcase sliding front/rear pointers.',
      data: {
        operations: [
          { op: 'enqueue', value: 12 },
          { op: 'enqueue', value: 25 },
          { op: 'enqueue', value: 38 },
          { op: 'dequeue' },
          { op: 'enqueue', value: 51 },
          { op: 'front' },
          { op: 'dequeue' },
          { op: 'enqueue', value: 64 },
        ],
      },
    },
    {
      id: 'underflow-guard',
      label: 'Underflow Error Guard',
      description: 'Demonstrates safe error reporting when dequeue/front run on an empty queue.',
      data: {
        operations: [
          { op: 'enqueue', value: 9 },
          { op: 'dequeue' },
          { op: 'dequeue' },
          { op: 'front' },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts empty so you can drive enqueue/dequeue/front live via Operations console.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseQueueCustomInput,
  createRandomInput: (): QueueInput => {
    const ops: QueueOperation[] = Array.from({ length: 4 }, () => ({
      op: 'enqueue' as const,
      value: Math.floor(Math.random() * 88) + 4,
    }));
    ops.push({ op: 'front' }, { op: 'dequeue' });
    return { operations: ops };
  },
  interactiveOps: [
    {
      id: 'enqueue',
      label: 'enqueue(el)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'value (e.g. 42)',
      defaultValue: '42',
      apply: (current, rawValue) => {
        const trimmed = rawValue.trim();
        if (!trimmed) return null;
        const num = Number(trimmed);
        return appendOp(current, { op: 'enqueue', value: Number.isFinite(num) ? num : trimmed });
      },
    },
    {
      id: 'dequeue',
      label: 'dequeue()',
      variant: 'outline',
      apply: (current) => appendOp(current, { op: 'dequeue' }),
    },
    {
      id: 'front',
      label: 'front()',
      variant: 'outline',
      apply: (current) => appendOp(current, { op: 'front' }),
    },
    {
      id: 'isEmpty',
      label: 'isEmpty()',
      variant: 'outline',
      apply: (current) => appendOp(current, { op: 'isEmpty' }),
    },
    {
      id: 'size',
      label: 'size()',
      variant: 'outline',
      apply: (current) => appendOp(current, { op: 'size' }),
    },
    {
      id: 'clear',
      label: 'clear()',
      variant: 'destructive',
      apply: (current) => appendOp(current, { op: 'clear' }),
    },
  ],
  generateSteps: generateQueueSteps,
};
