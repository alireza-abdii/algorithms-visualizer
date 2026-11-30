import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  LinearStructureItem,
  LinearStructurePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type StackOperation =
  | { op: 'push'; value: number | string }
  | { op: 'pop' }
  | { op: 'peek' }
  | { op: 'isEmpty' }
  | { op: 'size' }
  | { op: 'clear' };

export interface StackInput {
  operations: readonly StackOperation[];
}

const STACK_CODE = [
  'class Stack {',
  '  constructor() { this.items = []; }',
  '',
  '  push(el) {',
  '    this.items.push(el);',
  '  }',
  '',
  '  pop() {',
  '    if (this.isEmpty()) throw new Error("Stack is empty!");',
  '    return this.items.pop();',
  '  }',
  '',
  '  peek() {',
  '    if (this.isEmpty()) throw new Error("Stack is empty!");',
  '    return this.items[this.items.length - 1];',
  '  }',
  '',
  '  isEmpty() { return this.items.length === 0; }',
  '  size()    { return this.items.length; }',
  '  clear()   { this.items = []; }',
  '}',
].join('\n');

const DEFAULT_INPUT: StackInput = {
  operations: [
    { op: 'push', value: 10 },
    { op: 'push', value: 20 },
    { op: 'push', value: 30 },
    { op: 'peek' },
    { op: 'pop' },
    { op: 'size' },
    { op: 'isEmpty' },
    { op: 'clear' },
    { op: 'isEmpty' },
  ],
};

function parseOperationToken(token: string): StackOperation | null {
  const trimmed = token.trim();
  if (!trimmed) {
    return null;
  }

  const pushMatch = /^push\s*\(?\s*([^)\s,]+)\s*\)?$/i.exec(trimmed);
  if (pushMatch && pushMatch[1] !== undefined) {
    const rawVal = pushMatch[1];
    const num = Number(rawVal);
    return { op: 'push', value: Number.isFinite(num) ? num : rawVal };
  }

  const lower = trimmed.toLowerCase().replace(/[()]/g, '');
  if (lower === 'pop') return { op: 'pop' };
  if (lower === 'peek') return { op: 'peek' };
  if (lower === 'isempty' || lower === 'empty') return { op: 'isEmpty' };
  if (lower === 'size') return { op: 'size' };
  if (lower === 'clear') return { op: 'clear' };

  const num = Number(trimmed);
  if (Number.isFinite(num)) {
    return { op: 'push', value: num };
  }

  return { op: 'push', value: trimmed };
}

export function parseStackCustomInput(raw: string): StackInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 24) {
    return null;
  }

  const operations: StackOperation[] = [];
  for (const token of tokens) {
    const parsed = parseOperationToken(token);
    if (!parsed) {
      return null;
    }
    operations.push(parsed);
  }

  return { operations };
}

export function generateStackSteps(
  input: StackInput
): readonly VisualizationStep<LinearStructurePayload>[] {
  const steps: VisualizationStep<LinearStructurePayload>[] = [];
  let items: LinearStructureItem[] = [];
  let nextUid = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const snapshotItems = (
    overrideLastState?: SemanticVizState,
    markAllState?: SemanticVizState
  ): LinearStructureItem[] =>
    items.map((item, idx) => ({
      ...item,
      state:
        markAllState ??
        (overrideLastState && idx === items.length - 1 ? overrideLastState : 'default'),
    }));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'linear-structure',
      structure: 'stack',
      items: [],
      headLabel: 'top: empty',
    },
    highlights: {},
    activeLines: [1, 2],
    explanation: 'Construct empty Stack: items = [] (LIFO chamber initialized).',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'push') {
      const uid = `stk-${nextUid++}`;
      items = [...items, { id: uid, value: operation.value }];
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'stack',
          items: snapshotItems('active'),
          headLabel: `top = ${String(operation.value)}`,
          operationResult: `pushed ${String(operation.value)}`,
        },
        highlights: { [items.length - 1]: 'active' },
        activeLines: [4, 5],
        explanation: `push(${String(operation.value)}): place ${String(operation.value)} onto the top of the LIFO chamber (size → ${items.length}).`,
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: Math.min(1, items.length / 8) },
      });
    } else if (operation.op === 'pop') {
      if (items.length === 0) {
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'stack',
            items: [],
            headLabel: 'top: empty',
            operationResult: 'Error: Stack is empty!',
          },
          highlights: {},
          activeLines: [8, 9],
          explanation: 'pop(): isEmpty() is true — guarded underflow throws "Stack is empty!".',
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.2 },
        });
      } else {
        const topItem = items[items.length - 1];
        const removedValue = topItem?.value ?? '';
        items = items.slice(0, -1);
        arrayAccesses++;
        const newTop = items[items.length - 1];

        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'stack',
            items: snapshotItems(),
            headLabel: newTop ? `top = ${String(newTop.value)}` : 'top: empty',
            operationResult: `popped ${String(removedValue)}`,
          },
          highlights: {},
          activeLines: [8, 10],
          explanation: `pop(): remove and return top element ${String(removedValue)} (new size = ${items.length}).`,
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: Math.min(1, (items.length + 1) / 8) },
        });
      }
    } else if (operation.op === 'peek') {
      if (items.length === 0) {
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'stack',
            items: [],
            headLabel: 'top: empty',
            operationResult: 'Error: Stack is empty!',
          },
          highlights: {},
          activeLines: [13, 14],
          explanation: 'peek(): stack is empty — guarded underflow throws "Stack is empty!".',
          metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
        });
      } else {
        const topItem = items[items.length - 1];
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'stack',
            items: snapshotItems('found'),
            headLabel: `top = ${String(topItem?.value ?? '')}`,
            operationResult: `${String(topItem?.value ?? '')}`,
          },
          highlights: { [items.length - 1]: 'found' },
          activeLines: [13, 15],
          explanation: `peek(): inspect top slot items[${items.length - 1}] = ${String(topItem?.value ?? '')} without mutating the stack.`,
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
          structure: 'stack',
          items: snapshotItems(undefined, empty ? undefined : 'sorted'),
          headLabel: empty ? 'top: empty' : `top = ${String(items[items.length - 1]?.value ?? '')}`,
          operationResult: `isEmpty() → ${empty}`,
        },
        highlights: {},
        activeLines: [18],
        explanation: `isEmpty(): this.items.length === 0 evaluates to ${empty}.`,
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
      });
    } else if (operation.op === 'size') {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'stack',
          items: snapshotItems(undefined, 'active'),
          headLabel:
            items.length > 0
              ? `top = ${String(items[items.length - 1]?.value ?? '')}`
              : 'top: empty',
          operationResult: `size() → ${items.length}`,
        },
        highlights: {},
        activeLines: [19],
        explanation: `size(): stack currently holds ${items.length} element${items.length === 1 ? '' : 's'}.`,
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
      });
    } else if (operation.op === 'clear') {
      items = [];
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'stack',
          items: [],
          headLabel: 'top: empty',
          operationResult: 'cleared []',
        },
        highlights: {},
        activeLines: [20],
        explanation: 'clear(): reset this.items = [] — stack chamber emptied.',
        metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 0.3 },
      });
    }
  }

  return steps;
}

function appendOp(current: StackInput, op: StackOperation): StackInput {
  return {
    operations: [...current.operations, op],
  };
}

export const stackDefinition: AlgorithmDefinition<StackInput, LinearStructurePayload> = {
  id: 'D01',
  slug: 'stack',
  name: 'Stack (LIFO)',
  category: 'data-structures',
  subcategory: 'Linear Containers',
  source: 'repo',
  repoPath: 'Data-structure/Stack.js',
  stageType: 'linear-structure',
  summary:
    'Last-In, First-Out chamber supporting push, pop, peek, isEmpty, size, and clear operations.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(1)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: STACK_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-script',
      label: 'Repo Script (Stack.js)',
      description: 'Runs push(10), push(20), push(30), peek, pop, size, isEmpty, clear, isEmpty.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'grow-and-drain',
      label: 'Grow & Partial Drain',
      description: 'Builds a 4-item stack, inspects peek, pops twice, then pushes 99 on top.',
      data: {
        operations: [
          { op: 'push', value: 14 },
          { op: 'push', value: 28 },
          { op: 'push', value: 42 },
          { op: 'push', value: 56 },
          { op: 'peek' },
          { op: 'pop' },
          { op: 'pop' },
          { op: 'push', value: 99 },
        ],
      },
    },
    {
      id: 'underflow-guard',
      label: 'Underflow Error Guard',
      description: 'Demonstrates empty-stack protection throwing when popping/peeking at size 0.',
      data: {
        operations: [{ op: 'push', value: 7 }, { op: 'pop' }, { op: 'pop' }, { op: 'peek' }],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts empty so you can drive push/pop/peek live via the Operations console.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseStackCustomInput,
  createRandomInput: (): StackInput => {
    const count = 4;
    const ops: StackOperation[] = Array.from({ length: count }, () => ({
      op: 'push' as const,
      value: Math.floor(Math.random() * 88) + 4,
    }));
    ops.push({ op: 'peek' }, { op: 'pop' });
    return { operations: ops };
  },
  interactiveOps: [
    {
      id: 'push',
      label: 'push(el)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'value (e.g. 42)',
      defaultValue: '42',
      apply: (current, rawValue) => {
        const trimmed = rawValue.trim();
        if (!trimmed) return null;
        const num = Number(trimmed);
        return appendOp(current, { op: 'push', value: Number.isFinite(num) ? num : trimmed });
      },
    },
    {
      id: 'pop',
      label: 'pop()',
      variant: 'outline',
      apply: (current) => appendOp(current, { op: 'pop' }),
    },
    {
      id: 'peek',
      label: 'peek()',
      variant: 'outline',
      apply: (current) => appendOp(current, { op: 'peek' }),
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
  generateSteps: generateStackSteps,
};
