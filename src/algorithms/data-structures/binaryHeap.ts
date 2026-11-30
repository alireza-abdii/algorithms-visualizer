import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type MinHeapOperation =
  | { op: 'insert'; value: number }
  | { op: 'extractMin' }
  | { op: 'peek' };

export interface MinHeapInput {
  operations: readonly MinHeapOperation[];
}

const BINARY_HEAP_CODE = [
  'class MinHeap {',
  '  constructor() { this.heap = []; }',
  '  getParentIndex(i) { return Math.floor((i - 1) / 2); }',
  '  getLeftChildIndex(i) { return 2 * i + 1; }',
  '  getRightChildIndex(i) { return 2 * i + 2; }',
  '  swap(i, j) { [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]]; }',
  '',
  '  insert(value) {',
  '    this.heap.push(value);',
  '    this.heapifyUp(this.heap.length - 1);',
  '  }',
  '  heapifyUp(index) {',
  '    while (index > 0) {',
  '      const parent = this.getParentIndex(index);',
  '      if (this.heap[index] < this.heap[parent]) {',
  '        this.swap(index, parent);',
  '        index = parent;',
  '      } else break;',
  '    }',
  '  }',
  '  extractMin() {',
  '    if (this.heap.length === 0) return null;',
  '    if (this.heap.length === 1) return this.heap.pop();',
  '    const min = this.heap[0];',
  '    this.heap[0] = this.heap.pop();',
  '    this.heapifyDown(0);',
  '    return min;',
  '  }',
  '  heapifyDown(index) {',
  '    while (true) {',
  '      const left = this.getLeftChildIndex(index), right = this.getRightChildIndex(index);',
  '      let smallest = index;',
  '      if (left < this.heap.length && this.heap[left] < this.heap[smallest]) smallest = left;',
  '      if (right < this.heap.length && this.heap[right] < this.heap[smallest]) smallest = right;',
  '      if (smallest !== index) { this.swap(index, smallest); index = smallest; }',
  '      else break;',
  '    }',
  '  }',
  '  peek() { return this.heap.length > 0 ? this.heap[0] : null; }',
  '}',
].join('\n');

const DEFAULT_INPUT: MinHeapInput = {
  operations: [
    { op: 'insert', value: 10 },
    { op: 'insert', value: 20 },
    { op: 'insert', value: 5 },
    { op: 'insert', value: 6 },
    { op: 'insert', value: 1 },
    { op: 'extractMin' },
    { op: 'peek' },
  ],
};

function buildMinHeapTreePayload(
  heap: readonly number[],
  nodeOverrides: Record<number, SemanticVizState> = {},
  edgeOverrides: Record<string, SemanticVizState> = {},
  telemetry?: Record<string, string | number>
): GraphTreePayload {
  const n = heap.length;
  const maxDepth = Math.max(0, Math.floor(Math.log2(Math.max(1, n))));
  const canvasWidth = Math.max(420, 2 ** maxDepth * 72);
  const levelHeight = 76;

  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];

  for (let idx = 0; idx < n; idx++) {
    const val = heap[idx] ?? 0;
    const level = Math.floor(Math.log2(idx + 1));
    const levelStart = 2 ** level - 1;
    const posInLevel = idx - levelStart;
    const slotsInLevel = 2 ** level;
    const x = ((posInLevel + 0.5) / slotsInLevel) * canvasWidth;
    const y = 38 + level * levelHeight;

    nodes.push({
      id: String(idx),
      label: String(val),
      x: Math.round(x),
      y,
      badge: idx,
      state: nodeOverrides[idx] ?? 'default',
    });

    if (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      const edgeId = `${parentIdx}-${idx}`;
      edges.push({
        id: edgeId,
        from: String(parentIdx),
        to: String(idx),
        state: edgeOverrides[edgeId] ?? 'default',
      });
    }
  }

  return {
    kind: 'graph-tree',
    nodes,
    edges,
    directed: false,
    backingArray: heap.map((v, idx) => `[${idx}]=${v}`),
    ...(telemetry ? { distanceTable: telemetry } : {}),
  };
}

function parseOperationToken(token: string): MinHeapOperation | null {
  const trimmed = token.trim();
  if (!trimmed) return null;

  const insertMatch = /^(?:insert|push|add)\s*\(?\s*([^)\s,]+)\s*\)?$/i.exec(trimmed);
  if (insertMatch && insertMatch[1] !== undefined) {
    const num = Number(insertMatch[1]);
    return Number.isFinite(num) ? { op: 'insert', value: num } : null;
  }

  const lower = trimmed.toLowerCase().replace(/[()]/g, '');
  if (lower === 'extractmin' || lower === 'extract' || lower === 'pop') {
    return { op: 'extractMin' };
  }
  if (lower === 'peek' || lower === 'min') {
    return { op: 'peek' };
  }

  const num = Number(trimmed);
  return Number.isFinite(num) ? { op: 'insert', value: num } : null;
}

export function parseMinHeapCustomInput(raw: string): MinHeapInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 20) {
    return null;
  }

  const operations: MinHeapOperation[] = [];
  for (const token of tokens) {
    const parsed = parseOperationToken(token);
    if (!parsed) return null;
    operations.push(parsed);
  }
  return { operations };
}

export function generateMinHeapSteps(
  input: MinHeapInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const steps: VisualizationStep<GraphTreePayload>[] = [];
  const heap: number[] = [];
  let comparisons = 0;
  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const soundNorm = (val: number) => Math.max(0.08, Math.min(1, (val % 100) / 100));

  steps.push({
    id: stepId++,
    payload: buildMinHeapTreePayload([], {}, {}, { size: 0, min: 'null' }),
    highlights: {},
    activeLines: [1, 2],
    explanation: 'Construct empty MinHeap: backing array heap = [] initialized.',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'insert') {
      heap.push(operation.value);
      let index = heap.length - 1;
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: buildMinHeapTreePayload(
          heap,
          { [index]: 'active' },
          index > 0 ? { [`${Math.floor((index - 1) / 2)}-${index}`]: 'active' } : {},
          {
            op: `insert(${operation.value})`,
            index,
            parent: index > 0 ? Math.floor((index - 1) / 2) : 'root',
            min: heap[0] ?? 'null',
          }
        ),
        highlights: { [index]: 'active' },
        activeLines: [8, 9, 10],
        explanation: `insert(${operation.value}): push ${operation.value} at tail index ${index}; call heapifyUp(${index}).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: soundNorm(operation.value) },
      });

      while (index > 0) {
        const parentIndex = Math.floor((index - 1) / 2);
        const childVal = heap[index] ?? 0;
        const parentVal = heap[parentIndex] ?? 0;
        comparisons++;
        arrayAccesses += 2;
        const edgeId = `${parentIndex}-${index}`;

        if (childVal < parentVal) {
          steps.push({
            id: stepId++,
            payload: buildMinHeapTreePayload(
              heap,
              { [index]: 'compare', [parentIndex]: 'compare' },
              { [edgeId]: 'compare' },
              {
                child: `[${index}]=${childVal}`,
                parent: `[${parentIndex}]=${parentVal}`,
                action: 'swap up',
              }
            ),
            highlights: { [index]: 'compare', [parentIndex]: 'compare' },
            activeLines: [13, 14, 15],
            explanation: `Compare child heap[${index}] (${childVal}) < parent heap[${parentIndex}] (${parentVal}) — min-heap violation!`,
            metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'compare', valueNorm: soundNorm(childVal) },
          });

          heap[index] = parentVal;
          heap[parentIndex] = childVal;
          swaps++;
          arrayAccesses += 2;

          steps.push({
            id: stepId++,
            payload: buildMinHeapTreePayload(
              heap,
              { [index]: 'swap', [parentIndex]: 'swap' },
              { [edgeId]: 'swap' },
              {
                swapped: `${index} ↔ ${parentIndex}`,
                min: heap[0] ?? 'null',
              }
            ),
            highlights: { [index]: 'swap', [parentIndex]: 'swap' },
            activeLines: [16, 17],
            explanation: `Swap heap[${index}] and heap[${parentIndex}]; bubble up to index ${parentIndex}.`,
            metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'swap', valueNorm: soundNorm(childVal) },
          });

          index = parentIndex;
        } else {
          steps.push({
            id: stepId++,
            payload: buildMinHeapTreePayload(
              heap,
              { [index]: 'sorted', [parentIndex]: 'sorted' },
              { [edgeId]: 'sorted' },
              {
                child: `[${index}]=${childVal}`,
                parent: `[${parentIndex}]=${parentVal}`,
                status: 'heap-ok',
              }
            ),
            highlights: { [index]: 'sorted', [parentIndex]: 'sorted' },
            activeLines: [15, 18],
            explanation: `heap[${index}] (${childVal}) >= parent heap[${parentIndex}] (${parentVal}) — heap order satisfied, stop heapifyUp.`,
            metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          });
          break;
        }
      }
    } else if (operation.op === 'extractMin') {
      if (heap.length === 0) {
        steps.push({
          id: stepId++,
          payload: buildMinHeapTreePayload(heap, {}, {}, { op: 'extractMin()', result: 'null' }),
          highlights: {},
          activeLines: [22],
          explanation: 'extractMin(): heap is empty — return null.',
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        });
        continue;
      }

      if (heap.length === 1) {
        const minVal = heap.pop() ?? 0;
        arrayAccesses++;
        steps.push({
          id: stepId++,
          payload: buildMinHeapTreePayload(
            heap,
            {},
            {},
            {
              extracted: minVal,
              size: 0,
            }
          ),
          highlights: {},
          activeLines: [23],
          explanation: `extractMin(): pop sole root element ${minVal}; heap is now empty.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'found', valueNorm: soundNorm(minVal) },
        });
        continue;
      }

      const minVal = heap[0] ?? 0;
      const tailVal = heap.pop() ?? 0;
      heap[0] = tailVal;
      arrayAccesses += 2;

      steps.push({
        id: stepId++,
        payload: buildMinHeapTreePayload(
          heap,
          { 0: 'pivot' },
          {},
          { extracted: minVal, newRoot: tailVal, size: heap.length }
        ),
        highlights: { 0: 'pivot' },
        activeLines: [24, 25, 26],
        explanation: `extractMin() removes root min = ${minVal}, moves last element ${tailVal} to root [0], and runs heapifyDown(0).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: soundNorm(minVal) },
      });

      let index = 0;
      while (true) {
        const leftIdx = 2 * index + 1;
        const rightIdx = 2 * index + 2;
        let smallest = index;
        const curVal = heap[index] ?? 0;

        if (leftIdx < heap.length) {
          const leftVal = heap[leftIdx] ?? 0;
          comparisons++;
          arrayAccesses += 2;
          if (leftVal < (heap[smallest] ?? Infinity)) {
            smallest = leftIdx;
          }
        }

        if (rightIdx < heap.length) {
          const rightVal = heap[rightIdx] ?? 0;
          comparisons++;
          arrayAccesses += 2;
          if (rightVal < (heap[smallest] ?? Infinity)) {
            smallest = rightIdx;
          }
        }

        if (smallest !== index) {
          const swapVal = heap[smallest] ?? 0;
          const edgeId = `${index}-${smallest}`;

          steps.push({
            id: stepId++,
            payload: buildMinHeapTreePayload(
              heap,
              { [index]: 'compare', [smallest]: 'compare' },
              { [edgeId]: 'compare' },
              {
                node: `[${index}]=${curVal}`,
                smallestChild: `[${smallest}]=${swapVal}`,
              }
            ),
            highlights: { [index]: 'compare', [smallest]: 'compare' },
            activeLines: [32, 33, 34, 35],
            explanation: `Smallest child of [${index}] (${curVal}) is [${smallest}] (${swapVal}) — sift down.`,
            metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'compare', valueNorm: soundNorm(swapVal) },
          });

          heap[index] = swapVal;
          heap[smallest] = curVal;
          swaps++;
          arrayAccesses += 2;

          steps.push({
            id: stepId++,
            payload: buildMinHeapTreePayload(
              heap,
              { [index]: 'swap', [smallest]: 'swap' },
              { [edgeId]: 'swap' },
              { swapped: `${index} ↔ ${smallest}`, min: heap[0] ?? 'null' }
            ),
            highlights: { [index]: 'swap', [smallest]: 'swap' },
            activeLines: [35],
            explanation: `Swap heap[${index}] and heap[${smallest}]; continue heapifyDown(${smallest}).`,
            metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'swap', valueNorm: soundNorm(curVal) },
          });

          index = smallest;
        } else {
          steps.push({
            id: stepId++,
            payload: buildMinHeapTreePayload(
              heap,
              { [index]: 'sorted' },
              {},
              {
                settledAt: index,
                min: heap[0] ?? 'null',
              }
            ),
            highlights: { [index]: 'sorted' },
            activeLines: [36],
            explanation: `heap[${index}] (${curVal}) <= all children — min-heap invariant restored!`,
            metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          });
          break;
        }
      }
    } else if (operation.op === 'peek') {
      const minVal = heap.length > 0 ? (heap[0] ?? null) : null;
      if (heap.length > 0) {
        arrayAccesses++;
      }
      steps.push({
        id: stepId++,
        payload: buildMinHeapTreePayload(
          heap,
          heap.length > 0 ? { 0: 'found' } : {},
          {},
          { peek: minVal ?? 'null', size: heap.length }
        ),
        highlights: heap.length > 0 ? { 0: 'found' } : {},
        activeLines: [39],
        explanation:
          minVal !== null
            ? `peek(): root element heap[0] = ${minVal} in O(1) time without modifying heap.`
            : 'peek(): heap is empty, return null.',
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: minVal !== null ? soundNorm(minVal) : 0.2 },
      });
    }
  }

  return steps;
}

export const binaryHeapDefinition: AlgorithmDefinition<MinHeapInput, GraphTreePayload> = {
  id: 'D03',
  slug: 'binary-min-heap',
  name: 'Binary Min-Heap',
  category: 'data-structures',
  subcategory: 'Trees & Priority Queues',
  source: 'repo',
  repoPath: 'Data-structure/Binary-Heap.js',
  stageType: 'graph-tree',
  summary:
    'Array-backed complete binary tree preserving min-heap order via heapifyUp and heapifyDown.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(log n)',
    timeWorst: 'O(log n)',
    space: 'O(n)',
  },
  code: BINARY_HEAP_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-script',
      label: 'Repo Script (Binary-Heap.js)',
      description: 'Runs insert(10, 20, 5, 6, 1), extractMin(), and peek().',
      data: DEFAULT_INPUT,
    },
    {
      id: 'bubble-root',
      label: 'Root Bubble-Up Cascade',
      description: 'Inserts a small value at a deep leaf to animate full heapifyUp to index 0.',
      data: {
        operations: [
          { op: 'insert', value: 15 },
          { op: 'insert', value: 22 },
          { op: 'insert', value: 30 },
          { op: 'insert', value: 45 },
          { op: 'insert', value: 50 },
          { op: 'insert', value: 4 },
          { op: 'peek' },
        ],
      },
    },
    {
      id: 'multi-extract',
      label: 'Priority Extract Drain',
      description: 'Inserts 6 items then extracts the minimum three times in ascending order.',
      data: {
        operations: [
          { op: 'insert', value: 18 },
          { op: 'insert', value: 9 },
          { op: 'insert', value: 27 },
          { op: 'insert', value: 4 },
          { op: 'insert', value: 14 },
          { op: 'insert', value: 3 },
          { op: 'extractMin' },
          { op: 'extractMin' },
          { op: 'extractMin' },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts empty for interactive insert / extractMin / peek exploration.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseMinHeapCustomInput,
  createRandomInput: (): MinHeapInput => {
    const ops: MinHeapOperation[] = Array.from({ length: 6 }, () => ({
      op: 'insert' as const,
      value: Math.floor(Math.random() * 88) + 2,
    }));
    ops.push({ op: 'extractMin' }, { op: 'peek' });
    return { operations: ops };
  },
  interactiveOps: [
    {
      id: 'insert',
      label: 'insert(val)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'number (e.g. 3)',
      defaultValue: '3',
      apply: (current, rawValue) => {
        const num = Number(rawValue.trim());
        if (!Number.isFinite(num)) return null;
        return { operations: [...current.operations, { op: 'insert', value: num }] };
      },
    },
    {
      id: 'extractMin',
      label: 'extractMin()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'extractMin' }],
      }),
    },
    {
      id: 'peek',
      label: 'peek()',
      variant: 'outline',
      apply: (current) => ({
        operations: [...current.operations, { op: 'peek' }],
      }),
    },
    {
      id: 'reset',
      label: 'clear()',
      variant: 'destructive',
      apply: () => ({ operations: [] }),
    },
  ],
  generateSteps: generateMinHeapSteps,
};
