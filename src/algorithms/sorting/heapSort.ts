import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type HeapSortInput = readonly number[];

const HEAP_SORT_CODE = [
  'const heapSort = (arr) => {',
  '  const n = arr.length;',
  '',
  '  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {',
  '    heapify(arr, n, i);',
  '  }',
  '',
  '  for (let end = n - 1; end > 0; end--) {',
  '    [arr[0], arr[end]] = [arr[end], arr[0]];',
  '    heapify(arr, end, 0);',
  '  }',
  '',
  '  return arr;',
  '};',
  '',
  'const heapify = (arr, heapSize, root) => {',
  '  let largest = root;',
  '  const left = 2 * root + 1;',
  '  const right = 2 * root + 2;',
  '',
  '  if (left < heapSize && arr[left] > arr[largest]) largest = left;',
  '  if (right < heapSize && arr[right] > arr[largest]) largest = right;',
  '',
  '  if (largest !== root) {',
  '    [arr[root], arr[largest]] = [arr[largest], arr[root]];',
  '    heapify(arr, heapSize, largest);',
  '  }',
  '};',
].join('\n');

const STANDARD_ARRAY: HeapSortInput = [4, 10, 3, 5, 1, 14, 8, 12, 7];

function normalizeValue(val: number, minVal: number, range: number): number {
  if (range <= 0) {
    return 0.5;
  }
  return (val - minVal) / range;
}

function buildHeapTreeSnapshot(
  arr: readonly number[],
  heapSize: number,
  nodeOverrides: Record<number, SemanticVizState> = {},
  edgeOverrides: Record<string, SemanticVizState> = {}
): GraphTreePayload {
  const n = arr.length;
  const maxDepth = Math.max(0, Math.floor(Math.log2(Math.max(1, n))));
  const canvasWidth = Math.max(420, Math.pow(2, maxDepth) * 64);
  const levelHeight = 76;

  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];

  for (let idx = 0; idx < n; idx++) {
    const val = arr[idx] ?? 0;
    const level = Math.floor(Math.log2(idx + 1));
    const levelStart = Math.pow(2, level) - 1;
    const posInLevel = idx - levelStart;
    const slotsInLevel = Math.pow(2, level);
    const x = ((posInLevel + 0.5) / slotsInLevel) * canvasWidth;
    const y = 36 + level * levelHeight;

    const baseState: SemanticVizState = idx >= heapSize ? 'sorted' : 'default';
    const state = nodeOverrides[idx] ?? baseState;

    nodes.push({
      id: String(idx),
      label: String(val),
      x: Math.round(x),
      y,
      badge: idx,
      state,
    });

    if (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      const edgeId = `${parentIdx}-${idx}`;
      const isActiveHeapEdge = idx < heapSize && parentIdx < heapSize;
      const edgeState: SemanticVizState =
        edgeOverrides[edgeId] ?? (isActiveHeapEdge ? 'default' : 'eliminated');

      edges.push({
        id: edgeId,
        from: String(parentIdx),
        to: String(idx),
        state: edgeState,
      });
    }
  }

  const sortedTail = arr.slice(heapSize);
  return {
    kind: 'graph-tree',
    directed: false,
    weighted: false,
    nodes,
    edges,
    backingArray: [...arr],
    auxiliaryLabel: 'Heap Boundary & Sorted Suffix',
    auxiliaryQueueOrStack: [
      `heapSize = ${heapSize}`,
      sortedTail.length > 0 ? `sorted = [${sortedTail.join(', ')}]` : 'sorted = []',
    ],
  };
}

export function generateHeapSortSteps(
  input: HeapSortInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const arr = [...input];
  const n = arr.length;
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: buildHeapTreeSnapshot([], 0),
        highlights: {},
        activeLines: [13],
        explanation: 'Array is empty; nothing to sort.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const minVal = Math.min(...arr);
  const maxVal = Math.max(...arr);
  const range = maxVal - minVal;

  let comparisons = 0;
  let swaps = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: buildHeapTreeSnapshot(arr, n),
    highlights: {},
    activeLines: [2],
    explanation: `Initialize Heap Sort over ${n} elements. Phase 1 builds a Max-Heap bottom-up from index ${Math.max(
      0,
      Math.floor(n / 2) - 1
    )} down to 0.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  if (n === 1) {
    steps.push({
      id: stepId++,
      payload: buildHeapTreeSnapshot(arr, 0, { 0: 'sorted' }),
      highlights: { '0': 'sorted' },
      activeLines: [13],
      explanation: 'Single-element array is already sorted.',
      metrics: createMetricSnapshot({ steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
    return steps;
  }

  const siftDown = (heapSize: number, root: number, depth: number, phaseLabel: string): void => {
    let largest = root;
    const left = 2 * root + 1;
    const right = 2 * root + 2;

    const rootVal = arr[root];
    if (rootVal === undefined) {
      return;
    }

    steps.push({
      id: stepId++,
      payload: buildHeapTreeSnapshot(arr, heapSize, {
        [root]: 'pivot',
        ...(left < heapSize ? { [left]: 'active' } : {}),
        ...(right < heapSize ? { [right]: 'active' } : {}),
      }),
      highlights: { [String(root)]: 'pivot' },
      activeLines: [16, 17, 18, 19],
      explanation: `${phaseLabel}: heapify subtree rooted at [${root}] (${rootVal}) within heapSize = ${heapSize}.`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps,
        arrayAccesses,
        steps: stepId,
        recursionDepth: depth,
      }),
    });

    if (left < heapSize) {
      const leftVal = arr[left];
      const largestVal = arr[largest];
      if (leftVal !== undefined && largestVal !== undefined) {
        comparisons++;
        arrayAccesses += 2;
        const leftWins = leftVal > largestVal;
        if (leftWins) {
          largest = left;
        }
        steps.push({
          id: stepId++,
          payload: buildHeapTreeSnapshot(
            arr,
            heapSize,
            {
              [root]: 'pivot',
              [left]: leftWins ? 'found' : 'compare',
              ...(right < heapSize ? { [right]: 'default' } : {}),
            },
            { [`${root}-${left}`]: leftWins ? 'found' : 'compare' }
          ),
          highlights: { [String(left)]: leftWins ? 'found' : 'compare' },
          activeLines: [21],
          explanation: `Compare left child [${left}] (${leftVal}) > [${root}] (${largestVal}): ${
            leftWins ? `largest becomes [${left}] (${leftVal}).` : 'keep current largest.'
          }`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            arrayAccesses,
            steps: stepId,
            recursionDepth: depth,
          }),
          soundEvent: {
            type: 'compare',
            valueNorm: normalizeValue(leftVal, minVal, range),
          },
        });
      }
    }

    if (right < heapSize) {
      const rightVal = arr[right];
      const largestVal = arr[largest];
      if (rightVal !== undefined && largestVal !== undefined) {
        comparisons++;
        arrayAccesses += 2;
        const rightWins = rightVal > largestVal;
        const prevLargest = largest;
        if (rightWins) {
          largest = right;
        }
        steps.push({
          id: stepId++,
          payload: buildHeapTreeSnapshot(
            arr,
            heapSize,
            {
              [root]: 'pivot',
              ...(prevLargest !== root ? { [prevLargest]: 'active' } : {}),
              [right]: rightWins ? 'found' : 'compare',
            },
            { [`${root}-${right}`]: rightWins ? 'found' : 'compare' }
          ),
          highlights: { [String(right)]: rightWins ? 'found' : 'compare' },
          activeLines: [22],
          explanation: `Compare right child [${right}] (${rightVal}) > [${prevLargest}] (${largestVal}): ${
            rightWins ? `largest becomes [${right}] (${rightVal}).` : 'keep current largest.'
          }`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            arrayAccesses,
            steps: stepId,
            recursionDepth: depth,
          }),
          soundEvent: {
            type: 'compare',
            valueNorm: normalizeValue(rightVal, minVal, range),
          },
        });
      }
    }

    if (largest !== root) {
      const a = arr[root];
      const b = arr[largest];
      if (a !== undefined && b !== undefined) {
        arr[root] = b;
        arr[largest] = a;
        swaps++;
        arrayAccesses += 4;

        steps.push({
          id: stepId++,
          payload: buildHeapTreeSnapshot(
            arr,
            heapSize,
            { [root]: 'swap', [largest]: 'swap' },
            { [`${root}-${largest}`]: 'swap' }
          ),
          highlights: { [String(root)]: 'swap', [String(largest)]: 'swap' },
          activeLines: [24, 25, 26],
          explanation: `Swap [${root}] (${a}) with larger child [${largest}] (${b}) and sift down recursively.`,
          metrics: createMetricSnapshot({
            comparisons,
            swaps,
            arrayAccesses,
            steps: stepId,
            recursionDepth: depth,
          }),
          soundEvent: {
            type: 'swap',
            valueNorm: normalizeValue(b, minVal, range),
          },
        });

        siftDown(heapSize, largest, depth + 1, phaseLabel);
      }
    }
  };

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    steps.push({
      id: stepId++,
      payload: buildHeapTreeSnapshot(arr, n, { [i]: 'active' }),
      highlights: { [String(i)]: 'active' },
      activeLines: [4, 5],
      explanation: `Build Max-Heap: heapify internal node index ${i} (${arr[i]}).`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    });
    siftDown(n, i, 1, 'Build Max-Heap');
  }

  for (let end = n - 1; end > 0; end--) {
    const maxRoot = arr[0];
    const tailVal = arr[end];
    if (maxRoot === undefined || tailVal === undefined) {
      continue;
    }

    arr[0] = tailVal;
    arr[end] = maxRoot;
    swaps++;
    arrayAccesses += 4;

    steps.push({
      id: stepId++,
      payload: buildHeapTreeSnapshot(arr, end, {
        0: 'swap',
        [end]: 'found',
      }),
      highlights: { '0': 'swap', [String(end)]: 'found' },
      activeLines: [8, 9],
      explanation: `Extract Max: swap heap root [0] (${maxRoot}) into sorted position [${end}] (replacing ${tailVal}); shrink heapSize to ${end}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: {
        type: 'found',
        valueNorm: normalizeValue(maxRoot, minVal, range),
      },
    });

    if (end > 1) {
      steps.push({
        id: stepId++,
        payload: buildHeapTreeSnapshot(arr, end, { 0: 'pivot' }),
        highlights: { '0': 'pivot' },
        activeLines: [10],
        explanation: `Restore Max-Heap invariant from root [0] (${arr[0]}) with heapSize = ${end}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      });
      siftDown(end, 0, 1, 'Restore Max-Heap');
    }
  }

  steps.push({
    id: stepId++,
    payload: buildHeapTreeSnapshot(arr, 0),
    highlights: Object.fromEntries(arr.map((_, idx) => [String(idx), 'sorted'])),
    activeLines: [13],
    explanation: `Heap Sort complete across ${n} elements (${comparisons} comparisons, ${swaps} swaps).`,
    metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const heapSortDefinition: AlgorithmDefinition<HeapSortInput, GraphTreePayload> = {
  id: 'S06',
  slug: 'heap-sort',
  name: 'Heap Sort',
  category: 'sorting',
  subcategory: 'Tree-Based Sorts',
  source: 'added',
  stageType: 'graph-tree',
  summary:
    'Builds a binary Max-Heap bottom-up and repeatedly extracts the root maximum into the sorted tail.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log n)',
    timeWorst: 'O(n log n)',
    space: 'O(1)',
  },
  code: HEAP_SORT_CODE,
  defaultInput: STANDARD_ARRAY,
  presets: [
    {
      id: 'standard',
      label: 'Standard (9 items)',
      description: 'Balanced 9-node tree showcasing build-heap and root extraction.',
      data: STANDARD_ARRAY,
    },
    {
      id: 'compact',
      label: 'Compact (7 items)',
      description: 'Complete 3-level binary tree for fast inspection.',
      data: [12, 11, 13, 5, 6, 7, 19],
    },
    {
      id: 'ascending',
      label: 'Ascending Input',
      description: 'Sorted input triggers full sift-ups during Max-Heap construction.',
      data: [3, 7, 11, 15, 19, 23, 27],
    },
    {
      id: 'already-heap',
      label: 'Already Max-Heap',
      description: 'Starts in valid Max-Heap order and proceeds straight to extractions.',
      data: [50, 35, 40, 20, 15, 25, 10],
    },
  ],
  parseCustomInput: (raw: string): HeapSortInput | null => {
    const nums = raw
      .split(/[,\s]+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0)
      .map((token) => Number(token));

    if (nums.length < 2 || nums.length > 15 || nums.some((num) => !Number.isFinite(num))) {
      return null;
    }
    return nums;
  },
  createRandomInput: (): HeapSortInput =>
    Array.from({ length: 9 }, () => Math.floor(Math.random() * 80) + 5),
  generateSteps: generateHeapSortSteps,
};
