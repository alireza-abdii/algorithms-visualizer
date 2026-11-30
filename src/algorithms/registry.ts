import { avlTreeDefinition } from '@/algorithms/data-structures/avlTree';
import { binaryHeapDefinition } from '@/algorithms/data-structures/binaryHeap';
import { bstDefinition } from '@/algorithms/data-structures/bst';
import { doublyLinkedListDefinition } from '@/algorithms/data-structures/doublyLinkedList';
import { hashTableDefinition } from '@/algorithms/data-structures/hashTable';
import { queueDefinition } from '@/algorithms/data-structures/queue';
import { singlyLinkedListDefinition } from '@/algorithms/data-structures/singlyLinkedList';
import { stackDefinition } from '@/algorithms/data-structures/stack';
import { trieDefinition } from '@/algorithms/data-structures/trie';
import { unionFindDefinition } from '@/algorithms/data-structures/unionFind';
import { bellmanFordDefinition } from '@/algorithms/problems/bellmanFord';
import { bfsShortestPathDefinition } from '@/algorithms/problems/bfsShortestPath';
import { closestPairOfPointsDefinition } from '@/algorithms/problems/closestPairOfPoints';
import { containerWithMostWaterDefinition } from '@/algorithms/problems/containerWithMostWater';
import { dijkstraDefinition } from '@/algorithms/problems/dijkstra';
import { epsilonGreedyDefinition } from '@/algorithms/problems/epsilonGreedy';
import { extendedEuclidDefinition } from '@/algorithms/problems/extendedEuclid';
import { factorialDefinition } from '@/algorithms/problems/factorial';
import { fibonacciDpDefinition } from '@/algorithms/problems/fibonacci';
import { findDuplicatesInArrayDefinition } from '@/algorithms/problems/findDuplicatesInArray';
import { findMaximumSubarrayDefinition } from '@/algorithms/problems/findMaximumSubarray';
import { findMinAndMaxDefinition } from '@/algorithms/problems/findMinAndMax';
import { findMissingNumberDefinition } from '@/algorithms/problems/findMissingNumber';
import { findMostRepeatedWordDefinition } from '@/algorithms/problems/findMostRepeatedWord';
import { findPairsDefinition } from '@/algorithms/problems/findPairs';
import { firstNonRepeatedCharDefinition } from '@/algorithms/problems/firstNonRepeatedChar';
import { floydWarshallDefinition } from '@/algorithms/problems/floydWarshall';
import { greatestCommonDivisorDefinition } from '@/algorithms/problems/greatestCommonDivisor';
import { greedyActivitySelectorDefinition } from '@/algorithms/problems/greedyActivitySelector';
import { huffmanDefinition } from '@/algorithms/problems/huffman';
import { isPalindromeDefinition } from '@/algorithms/problems/isPalindrome';
import { isPrimeDefinition } from '@/algorithms/problems/isPrime';
import { knapsackDefinition } from '@/algorithms/problems/knapsack';
import { kruskalDefinition } from '@/algorithms/problems/kruskal';
import { labelCorrectingDefinition } from '@/algorithms/problems/labelCorrecting';
import { lcsLengthDefinition } from '@/algorithms/problems/lcsLength';
import { longestIncreasingSubsequenceDefinition } from '@/algorithms/problems/longestIncreasingSubsequence';
import { longestUniqueSubstringDefinition } from '@/algorithms/problems/longestUniqueSubstring';
import { matrixChainOrderDefinition } from '@/algorithms/problems/matrixChainOrder';
import { matrixMultiplyDefinition } from '@/algorithms/problems/matrixMultiply';
import { nQueensDefinition } from '@/algorithms/problems/nQueens';
import { optimalBstDefinition } from '@/algorithms/problems/optimalBst';
import { primDefinition } from '@/algorithms/problems/prim';
import { removeDuplicatesInStringDefinition } from '@/algorithms/problems/removeDuplicatesInString';
import { rodCuttingDpDefinition } from '@/algorithms/problems/rodCuttingDp';
import { rodCuttingRecursiveDefinition } from '@/algorithms/problems/rodCuttingRecursive';
import { sieveOfEratosthenesDefinition } from '@/algorithms/problems/sieveOfEratosthenes';
import { squareMatrixMultiplyDefinition } from '@/algorithms/problems/squareMatrixMultiply';
import { squareMatrixMultiplyRecursiveDefinition } from '@/algorithms/problems/squareMatrixMultiplyRecursive';
import { strassenDefinition } from '@/algorithms/problems/strassen';
import { topologicalSortDefinition } from '@/algorithms/problems/topologicalSort';
import { validParenthesesDefinition } from '@/algorithms/problems/validParentheses';
import { aStarSearchDefinition } from '@/algorithms/searching/aStarSearch';
import { bfsDefinition } from '@/algorithms/searching/bfs';
import { binarySearchDefinition } from '@/algorithms/searching/binarySearch';
import { boyerMooreDefinition } from '@/algorithms/searching/boyerMoore';
import { dfsRecursiveDefinition } from '@/algorithms/searching/dfsRecursive';
import { dfsStackDefinition } from '@/algorithms/searching/dfsStack';
import { exponentialSearchDefinition } from '@/algorithms/searching/exponentialSearch';
import { interpolationSearchDefinition } from '@/algorithms/searching/interpolationSearch';
import { jumpSearchDefinition } from '@/algorithms/searching/jumpSearch';
import { kmpDefinition } from '@/algorithms/searching/kmp';
import { linearSearchDefinition } from '@/algorithms/searching/linearSearch';
import { rabinKarpDefinition } from '@/algorithms/searching/rabinKarp';
import { suffixAndLcpDefinition } from '@/algorithms/searching/suffixAndLcpArray';
import { ternarySearchDefinition } from '@/algorithms/searching/ternarySearch';
import { zAlgorithmDefinition } from '@/algorithms/searching/zAlgorithm';
import { bubbleSortDefinition } from '@/algorithms/sorting/bubbleSort';
import { countingSortDefinition } from '@/algorithms/sorting/countingSort';
import { heapSortDefinition } from '@/algorithms/sorting/heapSort';
import { insertionSortDefinition } from '@/algorithms/sorting/insertionSort';
import { mergeSortDefinition } from '@/algorithms/sorting/mergeSort';
import { quickSortDefinition } from '@/algorithms/sorting/quickSort';
import { radixSortDefinition } from '@/algorithms/sorting/radixSort';
import { selectionSortDefinition } from '@/algorithms/sorting/selectionSort';
import { shellSortDefinition } from '@/algorithms/sorting/shellSort';
import type {
  AlgorithmCategoryId,
  AlgorithmComplexity,
  AlgorithmDefinition,
  AlgorithmParadigm,
  AlgorithmSourceOrigin,
  CategoryMeta,
  CurriculumTrackId,
  StagePayload,
  StepMetrics,
  VisualizationStep,
  VisualizerStageType,
} from '@/types/visualization';

export const CURRICULUM_TRACKS: readonly {
  id: CurriculumTrackId;
  label: string;
  shortLabel: string;
  subtitle: string;
}[] = [
  {
    id: 'foundations',
    label: 'Track I · Core Foundations',
    shortLabel: 'Foundations',
    subtitle: 'Memory layout, structural invariants, comparison ordering, and interval probing.',
  },
  {
    id: 'domains',
    label: 'Track II · Domain Algorithms',
    shortLabel: 'Domains',
    subtitle:
      'Linear array scans, two-pointers, string automata, graph traversals, shortest paths, and MSTs.',
  },
  {
    id: 'paradigms',
    label: 'Track III · Design Paradigms & Math',
    shortLabel: 'Paradigms & Math',
    subtitle:
      'Dynamic programming, greedy choices, divide & conquer algebra, backtracking, and number theory.',
  },
];

export const ALGORITHM_CATEGORIES: readonly CategoryMeta[] = [
  {
    id: 'data-structures',
    track: 'foundations',
    trackLabel: 'Track I · Foundations',
    title: 'Data Structures',
    shortTitle: 'Data Structures',
    description:
      'Interactive LIFO/FIFO containers, pointer lists, balanced BST/AVL trees, heaps, tries, hash chains, and disjoint sets.',
    primaryStages: 'LinearStructureStage · GraphTreeCanvas · HashBucketStage',
  },
  {
    id: 'sorting',
    track: 'foundations',
    trackLabel: 'Track I · Foundations',
    title: 'Sorting Algorithms',
    shortTitle: 'Sorting',
    description:
      'Quadratic comparison sorts, O(n log n) divide-and-conquer & heap sorts, and linear-time Radix/Counting sorts.',
    primaryStages: 'ArrayBarStage · GraphTreeCanvas (Heap)',
  },
  {
    id: 'searching',
    track: 'foundations',
    trackLabel: 'Track I · Foundations',
    title: 'Ordered Array Search',
    shortTitle: 'Array Search',
    description:
      'Sequential scans, binary halving, √n block leaps, slope interpolation, exponential doubling, and ternary trisection.',
    primaryStages: 'MemoryCellStage',
  },
  {
    id: 'arrays-hashing',
    track: 'domains',
    trackLabel: 'Track II · Domains',
    title: 'Arrays, Hashing & Two-Pointers',
    shortTitle: 'Arrays & Pointers',
    description:
      'Hash-set lookups, frequency maps, elastic sliding windows, converging two-pointers, and linear-pass invariants.',
    primaryStages: 'MemoryCellStage · ArrayBarStage · LinearStructureStage',
  },
  {
    id: 'strings',
    track: 'domains',
    trackLabel: 'Track II · Domains',
    title: 'Strings & Pattern Matching',
    shortTitle: 'String Matching',
    description:
      'Zero-backtrack LPS tables, polynomial rolling hashes, Z-boxes, suffix/LCP arrays, and sublinear bad-character leaps.',
    primaryStages: 'StringPatternStage · MatrixGridStage',
  },
  {
    id: 'graphs',
    track: 'domains',
    trackLabel: 'Track II · Domains',
    title: 'Graphs, Pathfinding & MST',
    shortTitle: 'Graphs & Paths',
    description:
      'BFS/DFS traversals, DAG topological order, A* heuristics, Dijkstra/Bellman-Ford/SPFA/Floyd-Warshall, and Kruskal/Prim MSTs.',
    primaryStages: 'GraphTreeCanvas · PathfindingGridStage · MatrixGridStage',
  },
  {
    id: 'dynamic-programming',
    track: 'paradigms',
    trackLabel: 'Track III · Paradigms',
    title: 'Dynamic Programming',
    shortTitle: 'Dynamic Prog.',
    description:
      '1D/2D bottom-up tabulation, top-down memoization caches, state dependency arrows, and optimal solution tracebacks.',
    primaryStages: 'MatrixGridStage · MemoryCellStage · CallStackPanel · ArrayBarStage',
  },
  {
    id: 'greedy',
    track: 'paradigms',
    trackLabel: 'Track III · Paradigms',
    title: 'Greedy & Online Bandits',
    shortTitle: 'Greedy & Bandits',
    description:
      'Earliest-finish interval scheduling, optimal prefix Huffman trees, and ε-greedy exploration vs exploitation.',
    primaryStages: 'IntervalTimelineStage · GraphTreeCanvas · BanditStage',
  },
  {
    id: 'divide-and-conquer',
    track: 'paradigms',
    trackLabel: 'Track III · Paradigms',
    title: 'Divide & Conquer & Matrix Algebra',
    shortTitle: 'Divide & Conquer',
    description:
      'Geometric closest-pair planes, crossing-midpoint max subarrays, block matrix recursion, and Strassen O(n^2.81).',
    primaryStages: 'GeometryPlaneStage · MatrixGridStage · ArrayBarStage',
  },
  {
    id: 'math-backtracking',
    track: 'paradigms',
    trackLabel: 'Track III · Paradigms',
    title: 'Backtracking, Recursion & Number Theory',
    shortTitle: 'Math & Backtrack',
    description:
      'N-Queens constraint pruning, call-stack recursion, Euclidean & Bézout GCDs, primality tests, and prime sieves.',
    primaryStages: 'ChessboardStage · CallStackPanel · MatrixGridStage · MemoryCellStage',
  },
];

export function createMetricSnapshot(partial: Partial<StepMetrics> = {}): StepMetrics {
  return {
    comparisons: partial.comparisons ?? 0,
    swaps: partial.swaps ?? 0,
    arrayAccesses: partial.arrayAccesses ?? 0,
    steps: partial.steps ?? 0,
    recursionDepth: partial.recursionDepth ?? 0,
  };
}

interface CatalogSeed {
  id: string;
  slug: string;
  name: string;
  category: AlgorithmCategoryId;
  subcategory: string;
  source: AlgorithmSourceOrigin;
  repoPath?: string;
  stageType: VisualizerStageType;
  summary: string;
  complexity: AlgorithmComplexity;
}

function buildBaselinePayload(stageType: VisualizerStageType, name: string): StagePayload {
  switch (stageType) {
    case 'array-bars':
      return { kind: 'array-bars', values: [12, 24, 34, 23, 55, 7] };
    case 'memory-cells':
      return { kind: 'memory-cells', cells: [1, 3, 5, 7, 9, 11, 13, 15], target: 11 };
    case 'string-pattern':
      return { kind: 'string-pattern', text: 'ababcabcabababd', pattern: 'ababd', offset: 0 };
    case 'linear-structure':
      return {
        kind: 'linear-structure',
        structure: 'stack',
        items: [
          { id: 'n1', value: 10, state: 'default' },
          { id: 'n2', value: 20, state: 'active' },
          { id: 'n3', value: 30, state: 'found' },
        ],
      };
    case 'graph-tree':
      return {
        kind: 'graph-tree',
        directed: false,
        weighted: true,
        nodes: [
          { id: 'A', label: 'A', x: 80, y: 80, state: 'active' },
          { id: 'B', label: 'B', x: 220, y: 40, state: 'default' },
          { id: 'C', label: 'C', x: 220, y: 120, state: 'default' },
        ],
        edges: [
          { id: 'A-B', from: 'A', to: 'B', weight: 1, state: 'default' },
          { id: 'A-C', from: 'A', to: 'C', weight: 4, state: 'default' },
        ],
      };
    case 'matrix-grid':
      return {
        kind: 'matrix-grid',
        tables: [
          {
            id: 'dp',
            label: `${name} Table`,
            cells: [
              [0, 1, 1],
              [1, 2, 3],
            ],
          },
        ],
      };
    case 'call-stack':
      return {
        kind: 'call-stack',
        frames: [{ id: 'f0', call: `${name}()`, args: 'initial', state: 'active', depth: 0 }],
      };
    case 'interval-timeline':
      return {
        kind: 'interval-timeline',
        intervals: [
          { id: 'i1', label: 'A1', start: 0, end: 2, state: 'found' },
          { id: 'i2', label: 'A2', start: 1, end: 4, state: 'eliminated' },
        ],
        sweepTime: 2,
      };
    case 'bandit':
      return {
        kind: 'bandit',
        epsilon: 0.1,
        trial: 0,
        mode: 'exploit',
        selectedArm: 0,
        reward: 0,
        arms: [
          { id: 0, trueProb: 0.1, estimatedValue: 0, pullCount: 0 },
          { id: 1, trueProb: 0.5, estimatedValue: 0, pullCount: 0 },
          { id: 2, trueProb: 0.8, estimatedValue: 0, pullCount: 0 },
        ],
      };
    case 'geometry-plane':
      return {
        kind: 'geometry-plane',
        points: [
          { id: 'p1', x: 2, y: 3, state: 'active' },
          { id: 'p2', x: 3, y: 4, state: 'active' },
          { id: 'p3', x: 12, y: 10, state: 'default' },
        ],
      };
    case 'pathfinding-grid':
      return {
        kind: 'pathfinding-grid',
        rows: 3,
        cols: 3,
        cells: [
          { row: 0, col: 0, g: 0, h: 4, f: 4, state: 'active' },
          { row: 1, col: 1, wall: true, state: 'eliminated' },
          { row: 2, col: 2, g: 4, h: 0, f: 4, state: 'found' },
        ],
      };
    case 'hash-bucket':
      return {
        kind: 'hash-bucket',
        bucketCount: 5,
        hashFormula: 'hash(key) % 5',
        buckets: [
          { index: 0, entries: [] },
          { index: 1, entries: [{ key: 'alpha', value: 42, state: 'active' }] },
          { index: 2, entries: [] },
          { index: 3, entries: [] },
          { index: 4, entries: [] },
        ],
      };
    case 'chessboard':
      return {
        kind: 'chessboard',
        size: 4,
        queens: [{ row: 0, col: 1, state: 'found' }],
      };
  }
}

interface BaselineInput {
  values: readonly number[];
  label: string;
}

function buildBaselinePayloadFromInput(
  stageType: VisualizerStageType,
  name: string,
  input: BaselineInput
): StagePayload {
  const base = buildBaselinePayload(stageType, name);
  if (base.kind === 'array-bars') {
    return { ...base, values: input.values };
  }
  if (base.kind === 'memory-cells') {
    return {
      ...base,
      cells: input.values,
      target: input.values[Math.floor(input.values.length / 2)] ?? 0,
    };
  }
  return base;
}

function createPlaceholderEntry(seed: CatalogSeed): AlgorithmDefinition<unknown, StagePayload> {
  const baselineCode = [
    `// ${seed.id}: ${seed.name}`,
    seed.repoPath ? `// Source: ${seed.repoPath}` : '// Source: Curriculum addition',
    `function run${seed.slug.replace(/[^a-zA-Z0-9]/g, '')}(input) {`,
    '  const state = initialize(input);',
    '  const candidate = inspectCandidate(state);',
    '  if (compare(candidate, state) > 0) update(state);',
    '  return finalize(state);',
    '}',
  ].join('\n');

  const defaultInput: BaselineInput = {
    values: [12, 24, 34, 23, 55, 7],
    label: `${seed.name} Default`,
  };

  return {
    ...seed,
    code: baselineCode,
    defaultInput,
    presets: [
      {
        id: 'default',
        label: 'Default Studio Preset',
        description: seed.summary,
        data: defaultInput,
      },
      {
        id: 'compact',
        label: 'Compact Sample',
        description: 'Smaller 4-item trace for quick inspection.',
        data: { values: [8, 3, 14, 5], label: `${seed.name} Compact` },
      },
      {
        id: 'reverse',
        label: 'Reverse Order',
        description: 'Descending input stress sequence.',
        data: { values: [55, 42, 31, 19, 11, 4], label: `${seed.name} Reverse` },
      },
    ],
    parseCustomInput: (raw: string): BaselineInput | null => {
      const nums = raw
        .split(/[,\s]+/)
        .map((token) => token.trim())
        .filter((token) => token.length > 0)
        .map((token) => Number(token));
      if (nums.length < 2 || nums.some((n) => !Number.isFinite(n))) {
        return null;
      }
      return { values: nums.slice(0, 16), label: 'Custom Input' };
    },
    createRandomInput: (): BaselineInput => {
      const count = 6;
      const values = Array.from({ length: count }, () => Math.floor(Math.random() * 88) + 8);
      return { values, label: 'Randomized Sample' };
    },
    generateSteps: (rawInput: unknown): readonly VisualizationStep<StagePayload>[] => {
      const parsedInput =
        typeof rawInput === 'object' &&
        rawInput !== null &&
        'values' in rawInput &&
        Array.isArray((rawInput as BaselineInput).values)
          ? (rawInput as BaselineInput)
          : defaultInput;

      const payload = buildBaselinePayloadFromInput(seed.stageType, seed.name, parsedInput);

      return [
        {
          id: 0,
          payload,
          highlights: { 0: 'active' },
          pointers: [{ id: 'p0', label: 'i', index: 0, tone: 'active' }],
          activeLines: [4],
          explanation: `Initialize ${seed.name} with ${parsedInput.values.length} elements (${seed.stageType} stage).`,
          metrics: createMetricSnapshot({ steps: 1, arrayAccesses: 1 }),
        },
        {
          id: 1,
          payload,
          highlights: { 0: 'active', 1: 'compare' },
          pointers: [
            { id: 'p0', label: 'i', index: 0, tone: 'active' },
            { id: 'p1', label: 'j', index: 1, tone: 'compare' },
          ],
          activeLines: [5],
          explanation: `Inspect candidate boundary for ${seed.name} and read state pointers.`,
          metrics: createMetricSnapshot({ steps: 2, arrayAccesses: 3, comparisons: 1 }),
          soundEvent: { type: 'compare', valueNorm: 0.35 },
        },
        {
          id: 2,
          payload,
          highlights: { 1: 'compare', 2: 'pivot' },
          pointers: [
            { id: 'p1', label: 'j', index: 1, tone: 'compare' },
            { id: 'p2', label: 'pivot', index: 2, tone: 'pivot' },
          ],
          activeLines: [6],
          explanation: `Compare active values against invariant threshold before transitioning state.`,
          metrics: createMetricSnapshot({
            steps: 3,
            arrayAccesses: 5,
            comparisons: 2,
            recursionDepth: 1,
          }),
          soundEvent: { type: 'compare', valueNorm: 0.6 },
        },
        {
          id: 3,
          payload,
          highlights: { 0: 'sorted', 1: 'swap', 2: 'swap' },
          pointers: [
            { id: 'p1', label: 'j', index: 1, tone: 'swap' },
            { id: 'p2', label: 'k', index: 2, tone: 'swap' },
          ],
          activeLines: [6],
          explanation: `Commit state update for ${seed.name} and advance frontier markers.`,
          metrics: createMetricSnapshot({
            steps: 4,
            arrayAccesses: 7,
            comparisons: 2,
            swaps: 1,
            recursionDepth: 1,
          }),
          soundEvent: { type: 'swap', valueNorm: 0.78 },
        },
        {
          id: 4,
          payload,
          highlights: { 0: 'found', 1: 'sorted', 2: 'sorted' },
          pointers: [{ id: 'done', label: 'done', index: 0, tone: 'found' }],
          activeLines: [7],
          explanation: `${seed.name} baseline timeline complete. Full step generator arrives in its dedicated roadmap step.`,
          metrics: createMetricSnapshot({
            steps: 5,
            arrayAccesses: 8,
            comparisons: 2,
            swaps: 1,
            recursionDepth: 0,
          }),
          soundEvent: { type: 'complete', valueNorm: 1 },
        },
      ];
    },
  };
}

const CATALOG_SEEDS: readonly CatalogSeed[] = [
  // =========================================================================
  // 1. SORTING ALGORITHMS (9: 5 repo + 4 added)
  // =========================================================================
  {
    id: 'S01',
    slug: 'bubble-sort',
    name: 'Bubble Sort (Early-Exit)',
    category: 'sorting',
    subcategory: 'Comparison Sorts',
    source: 'repo',
    repoPath: 'Sort-Algorithms/Bubble-Sort.js',
    stageType: 'array-bars',
    summary:
      'Repeatedly steps through adjacent pairs, swapping out-of-order elements with early-exit detection.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(1)' },
  },
  {
    id: 'S02',
    slug: 'insertion-sort',
    name: 'Insertion Sort',
    category: 'sorting',
    subcategory: 'Comparison Sorts',
    source: 'repo',
    repoPath: 'Sort-Algorithms/Insertion-Sort.js',
    stageType: 'array-bars',
    summary:
      'Lifts each key element and shifts larger sorted prefix items right until its ordered slot opens.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(1)' },
  },
  {
    id: 'S03',
    slug: 'selection-sort',
    name: 'Selection Sort',
    category: 'sorting',
    subcategory: 'Comparison Sorts',
    source: 'added',
    stageType: 'array-bars',
    summary:
      'Scans the unsorted suffix to find the minimum element and swaps it into the growing sorted prefix.',
    complexity: { timeBest: 'O(n²)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(1)' },
  },
  {
    id: 'S04',
    slug: 'merge-sort',
    name: 'Merge Sort',
    category: 'sorting',
    subcategory: 'Divide & Conquer Sorts',
    source: 'repo',
    repoPath: 'Sort-Algorithms/Merge-Sort.js',
    stageType: 'array-bars',
    summary:
      'Recursively bisects the array and zippers sorted left and right subarrays in linear time.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(n)',
    },
  },
  {
    id: 'S05',
    slug: 'quick-sort',
    name: 'Quick Sort',
    category: 'sorting',
    subcategory: 'Divide & Conquer Sorts',
    source: 'repo',
    repoPath: 'Sort-Algorithms/Quick-Sort.js',
    stageType: 'array-bars',
    summary:
      'Partitions elements around a pivot threshold into smaller-left and larger-right subproblems.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n²)',
      space: 'O(log n)',
    },
  },
  {
    id: 'S06',
    slug: 'heap-sort',
    name: 'Heap Sort',
    category: 'sorting',
    subcategory: 'Tree-Based Sorts',
    source: 'added',
    stageType: 'graph-tree',
    summary:
      'Builds a binary max-heap and repeatedly extracts the root maximum into the sorted tail.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(1)',
    },
  },
  {
    id: 'S07',
    slug: 'counting-sort',
    name: 'Counting Sort',
    category: 'sorting',
    subcategory: 'Non-Comparison Sorts',
    source: 'added',
    stageType: 'array-bars',
    summary:
      'Tallies value frequencies and prefix sums to place non-negative integers stably in linear time.',
    complexity: {
      timeBest: 'O(n + k)',
      timeAverage: 'O(n + k)',
      timeWorst: 'O(n + k)',
      space: 'O(n + k)',
    },
  },
  {
    id: 'S08',
    slug: 'radix-sort',
    name: 'LSD Radix Sort',
    category: 'sorting',
    subcategory: 'Non-Comparison Sorts',
    source: 'repo',
    repoPath: 'Sort-Algorithms/Radix-Sort.js',
    stageType: 'array-bars',
    summary:
      'Sorts integers digit-by-digit from least significant to most significant place using stable counting buckets.',
    complexity: {
      timeBest: 'O(d(n + b))',
      timeAverage: 'O(d(n + b))',
      timeWorst: 'O(d(n + b))',
      space: 'O(n + b)',
    },
  },
  {
    id: 'S09',
    slug: 'shell-sort',
    name: 'Shell Sort',
    category: 'sorting',
    subcategory: 'Gap-Stride Sorts',
    source: 'added',
    stageType: 'array-bars',
    summary:
      'Generalizes insertion sort across shrinking h-gaps to move far-out-of-place values early.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n^1.25)',
      timeWorst: 'O(n²)',
      space: 'O(1)',
    },
  },

  // =========================================================================
  // 2. SEARCHING ALGORITHMS (15: 12 repo + 3 added)
  // =========================================================================
  {
    id: 'A01',
    slug: 'linear-search',
    name: 'Linear Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'added',
    stageType: 'memory-cells',
    summary:
      'Sequentially inspects each array slot from index 0 until the target matches or the list ends.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(1)' },
  },
  {
    id: 'A02',
    slug: 'binary-search',
    name: 'Binary Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'repo',
    repoPath: 'Search-Algorithms/Binary-Search.js',
    stageType: 'memory-cells',
    summary:
      'Halves a sorted search interval on every comparison using sliding left, mid, and right pointers.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(log n)', timeWorst: 'O(log n)', space: 'O(1)' },
  },
  {
    id: 'A03',
    slug: 'jump-search',
    name: 'Jump Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'repo',
    repoPath: 'Search-Algorithms/Jump-Search.js',
    stageType: 'memory-cells',
    summary:
      'Leaps forward in √n blocks until overshooting the target, then performs a linear walk in the block.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(√n)', timeWorst: 'O(√n)', space: 'O(1)' },
  },
  {
    id: 'A04',
    slug: 'interpolation-search',
    name: 'Interpolation Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'repo',
    repoPath: 'Search-Algorithms/Interpolation-Search.js',
    stageType: 'memory-cells',
    summary:
      'Estimates the target probe position geometrically along the value slope between low and high.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(log log n)', timeWorst: 'O(n)', space: 'O(1)' },
  },
  {
    id: 'A05',
    slug: 'exponential-search',
    name: 'Exponential Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'repo',
    repoPath: 'Search-Algorithms/Exponential-Search.js',
    stageType: 'memory-cells',
    summary:
      'Doubles the bound index (1, 2, 4, 8…) to bracket the target before running bounded Binary Search.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(log i)', timeWorst: 'O(log n)', space: 'O(1)' },
  },
  {
    id: 'A06',
    slug: 'ternary-search',
    name: 'Ternary Search',
    category: 'searching',
    subcategory: '1D Array Search',
    source: 'repo',
    repoPath: 'Search-Algorithms/Ternary-Search.js',
    stageType: 'memory-cells',
    summary:
      'Trisects a sorted range with mid1 and mid2 probes, discarding two-thirds of candidates per step.',
    complexity: {
      timeBest: 'O(1)',
      timeAverage: 'O(log₃ n)',
      timeWorst: 'O(log₃ n)',
      space: 'O(log₃ n)',
    },
  },
  {
    id: 'G01',
    slug: 'breadth-first-search',
    name: 'Breadth-First Search (BFS)',
    category: 'graphs',
    subcategory: 'Graph Traversals & Heuristics',
    source: 'repo',
    repoPath: 'Search-Algorithms/Breadth-First-Search.js',
    stageType: 'graph-tree',
    summary:
      'Explores graph vertices level-by-level in wave fronts using a FIFO queue and visited set.',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
    },
  },
  {
    id: 'G02',
    slug: 'depth-first-search-recursive',
    name: 'Depth-First Search (Recursive)',
    category: 'graphs',
    subcategory: 'Graph Traversals & Heuristics',
    source: 'repo',
    repoPath: 'Search-Algorithms/Depth-First-Search-Recursive.js',
    stageType: 'graph-tree',
    summary:
      'Plunges along each branch recursively via the call stack before backtracking to unvisited neighbors.',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
    },
  },
  {
    id: 'G03',
    slug: 'depth-first-search-stack',
    name: 'Depth-First Search (Iterative Stack)',
    category: 'graphs',
    subcategory: 'Graph Traversals & Heuristics',
    source: 'repo',
    repoPath: 'Search-Algorithms/Depth-First-Search-Stack.js',
    stageType: 'graph-tree',
    summary:
      'Simulates depth-first graph traversal with an explicit LIFO stack and visited tracking.',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
    },
  },
  {
    id: 'G04',
    slug: 'a-star-search',
    name: 'A* Heuristic Search',
    category: 'graphs',
    subcategory: 'Graph Traversals & Heuristics',
    source: 'added',
    stageType: 'pathfinding-grid',
    summary:
      'Guides shortest-path exploration using f(n) = g(n) + h(n) admissible heuristic priority.',
    complexity: {
      timeBest: 'O(E)',
      timeAverage: 'O(E log V)',
      timeWorst: 'O(E log V)',
      space: 'O(V)',
    },
  },
  {
    id: 'T01',
    slug: 'knuth-morris-pratt',
    name: 'Knuth-Morris-Pratt (KMP)',
    category: 'strings',
    subcategory: 'Exact & Rolling-Hash Pattern Matching',
    source: 'repo',
    repoPath: 'Search-Algorithms/Knuth-Morris-Pratt.js',
    stageType: 'string-pattern',
    summary:
      'Precomputes Longest Prefix Suffix (LPS) fallback shifts to match patterns without backtracking text index.',
    complexity: {
      timeBest: 'O(n + m)',
      timeAverage: 'O(n + m)',
      timeWorst: 'O(n + m)',
      space: 'O(m)',
    },
  },
  {
    id: 'T02',
    slug: 'rabin-karp',
    name: 'Rabin-Karp Rolling Hash',
    category: 'strings',
    subcategory: 'Exact & Rolling-Hash Pattern Matching',
    source: 'repo',
    repoPath: 'Search-Algorithms/Rabin-Karp.js',
    stageType: 'string-pattern',
    summary:
      'Slides a modular polynomial rolling hash window across text and verifies hash hits character-by-character.',
    complexity: {
      timeBest: 'O(n + m)',
      timeAverage: 'O(n + m)',
      timeWorst: 'O(nm)',
      space: 'O(1)',
    },
  },
  {
    id: 'T03',
    slug: 'z-algorithm',
    name: 'Z-Algorithm',
    category: 'strings',
    subcategory: 'Exact & Rolling-Hash Pattern Matching',
    source: 'repo',
    repoPath: 'Search-Algorithms/Z-Algorithm.js',
    stageType: 'string-pattern',
    summary:
      'Maintains a [left, right] Z-box over pattern + "$" + text to detect exact matches in linear time.',
    complexity: {
      timeBest: 'O(n + m)',
      timeAverage: 'O(n + m)',
      timeWorst: 'O(n + m)',
      space: 'O(n + m)',
    },
  },
  {
    id: 'T04',
    slug: 'suffix-array-lcp',
    name: 'Suffix Array & Kasai LCP',
    category: 'strings',
    subcategory: 'Exact & Rolling-Hash Pattern Matching',
    source: 'repo',
    repoPath: 'Search-Algorithms/Suffix-Array-and-LCP-Array.js',
    stageType: 'matrix-grid',
    summary:
      'Sorts all string suffixes lexicographically and runs Kasai’s linear pass to measure shared LCP lengths.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log² n)',
      timeWorst: 'O(n² log n)',
      space: 'O(n)',
    },
  },
  {
    id: 'T05',
    slug: 'boyer-moore',
    name: 'Boyer-Moore String Search',
    category: 'strings',
    subcategory: 'Exact & Rolling-Hash Pattern Matching',
    source: 'added',
    stageType: 'string-pattern',
    summary:
      'Compares pattern characters right-to-left and leaps past mismatches using the Bad-Character table.',
    complexity: { timeBest: 'O(n / m)', timeAverage: 'O(n)', timeWorst: 'O(nm)', space: 'O(Σ)' },
  },

  // =========================================================================
  // 3. DATA STRUCTURES (10: 3 repo + 7 added)
  // =========================================================================
  {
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
    complexity: { timeBest: 'O(1)', timeAverage: 'O(1)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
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
    complexity: { timeBest: 'O(1)', timeAverage: 'O(1)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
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
    complexity: { timeBest: 'O(1)', timeAverage: 'O(log n)', timeWorst: 'O(log n)', space: 'O(n)' },
  },
  {
    id: 'D04',
    slug: 'singly-linked-list',
    name: 'Singly Linked List',
    category: 'data-structures',
    subcategory: 'Pointer Structures',
    source: 'added',
    stageType: 'linear-structure',
    summary:
      'Chain of nodes linked via next pointers supporting head/tail/index insert, delete, search, and reverse.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'D05',
    slug: 'doubly-linked-list',
    name: 'Doubly Linked List',
    category: 'data-structures',
    subcategory: 'Pointer Structures',
    source: 'added',
    stageType: 'linear-structure',
    summary:
      'Bidirectional node chain with prev and next pointers enabling two-way traversal and O(1) end edits.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'D06',
    slug: 'binary-search-tree',
    name: 'Binary Search Tree (BST)',
    category: 'data-structures',
    subcategory: 'Trees & Priority Queues',
    source: 'added',
    stageType: 'graph-tree',
    summary:
      'Ordered binary tree supporting search, insert, 3-case delete, and inorder/preorder/postorder/level traversals.',
    complexity: { timeBest: 'O(log n)', timeAverage: 'O(log n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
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
  },
  {
    id: 'D08',
    slug: 'hash-table',
    name: 'Hash Table (Chaining)',
    category: 'data-structures',
    subcategory: 'Hashing & Sets',
    source: 'added',
    stageType: 'hash-bucket',
    summary:
      'Maps string keys via modular hashing into bucket slots with linked overflow chains and load factor tracking.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(1)', timeWorst: 'O(n)', space: 'O(n + M)' },
  },
  {
    id: 'D09',
    slug: 'trie',
    name: 'Trie (Prefix Tree)',
    category: 'data-structures',
    subcategory: 'Trees & Priority Queues',
    source: 'added',
    stageType: 'graph-tree',
    summary:
      'Multi-way character tree supporting O(L) insert, exact search, and prefix-matching traversal.',
    complexity: { timeBest: 'O(L)', timeAverage: 'O(L)', timeWorst: 'O(L)', space: 'O(Σ · N)' },
  },
  {
    id: 'D10',
    slug: 'union-find',
    name: 'Disjoint Set (Union-Find)',
    category: 'data-structures',
    subcategory: 'Hashing & Sets',
    source: 'added',
    stageType: 'graph-tree',
    summary:
      'Forest of parent-pointer trees supporting union by rank and find with path compression.',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(α(n))', timeWorst: 'O(α(n))', space: 'O(n)' },
  },

  // =========================================================================
  // 4. ALGORITHMIC PROBLEMS (42: 36 repo + 6 added)
  // =========================================================================
  {
    id: 'P01',
    slug: 'bfs-shortest-path',
    name: 'BFS Unweighted Shortest Path',
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/BFS-Shortest-Path.js',
    stageType: 'graph-tree',
    summary:
      'Computes minimum edge-hop distances from a source node in an unweighted graph via BFS levels.',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
    },
  },
  {
    id: 'P02',
    slug: 'dijkstra',
    name: "Dijkstra's Shortest Path",
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/Dijkstra.js',
    stageType: 'graph-tree',
    summary:
      'Greedily settles closest unvisited vertices using a MinHeap priority queue and relaxes outgoing edges.',
    complexity: {
      timeBest: 'O((V + E) log V)',
      timeAverage: 'O((V + E) log V)',
      timeWorst: 'O((V + E) log V)',
      space: 'O(V)',
    },
  },
  {
    id: 'P03',
    slug: 'bellman-ford',
    name: 'Bellman-Ford Shortest Path',
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/Bellman-Ford.js',
    stageType: 'graph-tree',
    summary:
      'Runs V - 1 full edge-relaxation passes supporting negative weights plus a V-th negative-cycle check.',
    complexity: {
      timeBest: 'O(V · E)',
      timeAverage: 'O(V · E)',
      timeWorst: 'O(V · E)',
      space: 'O(V)',
    },
  },
  {
    id: 'P04',
    slug: 'label-correcting',
    name: 'Label-Correcting (SPFA)',
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/Label-Correcting.js',
    stageType: 'graph-tree',
    summary:
      'Re-queues only vertices whose shortest distance improved, pruning redundant edge relaxations.',
    complexity: { timeBest: 'O(E)', timeAverage: 'O(E)', timeWorst: 'O(V · E)', space: 'O(V)' },
  },
  {
    id: 'P05',
    slug: 'floyd-warshall',
    name: 'Floyd-Warshall All-Pairs SP',
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/Floyd-Warshall.js',
    stageType: 'matrix-grid',
    summary:
      'Computes shortest paths between every vertex pair by iterating intermediate pivot vertex k.',
    complexity: { timeBest: 'O(V³)', timeAverage: 'O(V³)', timeWorst: 'O(V³)', space: 'O(V²)' },
  },
  {
    id: 'P06',
    slug: 'kruskal-mst',
    name: "Kruskal's MST",
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/Kruskal.js',
    stageType: 'graph-tree',
    summary:
      'Sorts edges by weight and adds non-cycling edges to the Minimum Spanning Tree using Union-Find.',
    complexity: {
      timeBest: 'O(E log E)',
      timeAverage: 'O(E log E)',
      timeWorst: 'O(E log E)',
      space: 'O(V)',
    },
  },
  {
    id: 'P07',
    slug: 'prim-mst',
    name: "Prim's MST",
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'repo',
    repoPath: 'Problems/Prim.js',
    stageType: 'graph-tree',
    summary:
      'Grows a single Minimum Spanning Tree outward by picking the minimum-weight cut edge per step.',
    complexity: { timeBest: 'O(V²)', timeAverage: 'O(V²)', timeWorst: 'O(V²)', space: 'O(V)' },
  },
  {
    id: 'P08',
    slug: 'topological-sort',
    name: "Topological Sort (Kahn's DAG)",
    category: 'graphs',
    subcategory: 'Shortest Paths, MST & DAGs',
    source: 'added',
    stageType: 'graph-tree',
    summary:
      'Repeatedly dequeues zero-indegree vertices and peels outgoing edges to order a DAG linearly.',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
    },
  },
  {
    id: 'P09',
    slug: 'fibonacci-dp',
    name: 'Fibonacci DP Tabulation',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Fibonacci.js',
    stageType: 'memory-cells',
    summary:
      'Fills bottom-up dp[0..n] cells iteratively by summing the two preceding state values.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'P10',
    slug: 'rod-cutting-dp',
    name: 'Rod Cutting (Bottom-Up DP)',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Rod-Cutting-DP.js',
    stageType: 'memory-cells',
    summary:
      'Tabulates optimal revenue dp[i] and first-cut length cuts[i] to reconstruct optimal rod slices.',
    complexity: { timeBest: 'O(n²)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(n)' },
  },
  {
    id: 'P11',
    slug: 'rod-cutting-recursive',
    name: 'Rod Cutting (Memoized Top-Down)',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Rod-Cutting-Recursive.js',
    stageType: 'call-stack',
    summary: 'Explores recursive rod splits top-down while caching subproblem profits in memo[n].',
    complexity: { timeBest: 'O(n²)', timeAverage: 'O(n²)', timeWorst: 'O(n²)', space: 'O(n)' },
  },
  {
    id: 'P12',
    slug: 'knapsack-01',
    name: '0/1 Knapsack',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Knapsack.js',
    stageType: 'matrix-grid',
    summary:
      'Solves weight-constrained value maximization via an (n+1)×(W+1) DP grid and item traceback.',
    complexity: {
      timeBest: 'O(n · W)',
      timeAverage: 'O(n · W)',
      timeWorst: 'O(n · W)',
      space: 'O(n · W)',
    },
  },
  {
    id: 'P13',
    slug: 'lcs-length',
    name: 'Longest Common Subsequence (LCS)',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/LCS-Length.js',
    stageType: 'matrix-grid',
    summary:
      'Populates a 2D DP matrix over two strings and traces diagonal matches backward to build the LCS.',
    complexity: {
      timeBest: 'O(m · n)',
      timeAverage: 'O(m · n)',
      timeWorst: 'O(m · n)',
      space: 'O(m · n)',
    },
  },
  {
    id: 'P14',
    slug: 'longest-increasing-subsequence',
    name: 'Longest Increasing Subsequence',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Longest-Increasing-Subsequence.js',
    stageType: 'array-bars',
    summary:
      'Dual-mode visualizer for O(n²) DP tabulation and O(n log n) Binary-Search patience tails.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n²)',
      space: 'O(n)',
    },
  },
  {
    id: 'P15',
    slug: 'matrix-chain-order',
    name: 'Matrix Chain Multiplication',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Matrix-Chain-Order.js',
    stageType: 'matrix-grid',
    summary:
      'Fills upper-triangular cost m[i][j] and split s[i][j] tables to find minimum scalar parenthesization.',
    complexity: { timeBest: 'O(n³)', timeAverage: 'O(n³)', timeWorst: 'O(n³)', space: 'O(n²)' },
  },
  {
    id: 'P16',
    slug: 'optimal-bst',
    name: 'Optimal Binary Search Tree',
    category: 'dynamic-programming',
    subcategory: 'Tabulation & Memoization',
    source: 'repo',
    repoPath: 'Problems/Optimal-BST.js',
    stageType: 'matrix-grid',
    summary:
      'Minimizes expected search cost across key hit probabilities p[] and dummy miss probabilities q[].',
    complexity: { timeBest: 'O(n³)', timeAverage: 'O(n³)', timeWorst: 'O(n³)', space: 'O(n²)' },
  },
  {
    id: 'P17',
    slug: 'greedy-activity-selector',
    name: 'Greedy Activity Selector',
    category: 'greedy',
    subcategory: 'Greedy Scheduling, Coding & Bandits',
    source: 'repo',
    repoPath: 'Problems/Greedy-Activity-Selector.js',
    stageType: 'interval-timeline',
    summary:
      'Sorts activities by earliest finish time and selects the maximum non-overlapping interval set.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(n)',
    },
  },
  {
    id: 'P18',
    slug: 'huffman-coding',
    name: 'Huffman Coding',
    category: 'greedy',
    subcategory: 'Greedy Scheduling, Coding & Bandits',
    source: 'repo',
    repoPath: 'Problems/Huffman.js',
    stageType: 'graph-tree',
    summary:
      'Repeatedly merges the two lowest-frequency nodes to synthesize optimal variable-length prefix codes.',
    complexity: {
      timeBest: 'O(n + k log k)',
      timeAverage: 'O(n + k log k)',
      timeWorst: 'O(n + k log k)',
      space: 'O(k)',
    },
  },
  {
    id: 'P19',
    slug: 'epsilon-greedy',
    name: 'Epsilon-Greedy Bandit',
    category: 'greedy',
    subcategory: 'Greedy Scheduling, Coding & Bandits',
    source: 'repo',
    repoPath: 'Problems/Epsilon-Greedy.js',
    stageType: 'bandit',
    summary:
      'Balances random ε exploration and greedy 1-ε exploitation while updating empirical arm estimates.',
    complexity: {
      timeBest: 'O(T · K)',
      timeAverage: 'O(T · K)',
      timeWorst: 'O(T · K)',
      space: 'O(K)',
    },
  },
  {
    id: 'P20',
    slug: 'closest-pair-of-points',
    name: 'Closest Pair of Points',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    source: 'repo',
    repoPath: 'Problems/Closest-Pair-of-Points.js',
    stageType: 'geometry-plane',
    summary:
      'Divides 2D points recursively along x-midpoints and checks candidate pairs inside the 2δ strip.',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log² n)',
      timeWorst: 'O(n log² n)',
      space: 'O(n)',
    },
  },
  {
    id: 'P21',
    slug: 'maximum-subarray',
    name: 'Maximum Subarray',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    source: 'repo',
    repoPath: 'Problems/Find-Maximum-Subarray.js',
    stageType: 'array-bars',
    summary:
      'Finds the contiguous slice with largest sum using Divide & Conquer (plus Kadane O(n) toggle).',
    complexity: {
      timeBest: 'O(n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(log n)',
    },
  },
  {
    id: 'P22',
    slug: 'matrix-multiply',
    name: 'Rectangular Matrix Multiply',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    source: 'repo',
    repoPath: 'Problems/Matrix-Multiply.js',
    stageType: 'matrix-grid',
    summary:
      'Computes C = A × B by sweeping inner dot-products across row i of A and column j of B.',
    complexity: {
      timeBest: 'O(rA·cB·cA)',
      timeAverage: 'O(rA·cB·cA)',
      timeWorst: 'O(rA·cB·cA)',
      space: 'O(rA·cB)',
    },
  },
  {
    id: 'P23',
    slug: 'square-matrix-multiply',
    name: 'Square Matrix Multiply',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    source: 'repo',
    repoPath: 'Problems/Square-Matrix-Multiply.js',
    stageType: 'matrix-grid',
    summary:
      'Multiplies n×n square matrices (standard O(n³) inner product with repo Hadamard-loop view toggle).',
    complexity: { timeBest: 'O(n²)', timeAverage: 'O(n³)', timeWorst: 'O(n³)', space: 'O(n²)' },
  },
  {
    id: 'P24',
    slug: 'square-matrix-multiply-recursive',
    name: 'Recursive Block Matrix Multiply',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    source: 'repo',
    repoPath: 'Problems/Square-Matrix-Multiply-Recursive.js',
    stageType: 'matrix-grid',
    summary:
      'Splits 2^k×2^k matrices into quadrants and executes 8 recursive block multiplications.',
    complexity: { timeBest: 'O(n³)', timeAverage: 'O(n³)', timeWorst: 'O(n³)', space: 'O(n²)' },
  },
  {
    id: 'P25',
    slug: 'strassen-multiply',
    name: "Strassen's Matrix Multiply",
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    source: 'repo',
    repoPath: 'Problems/Strassen.js',
    stageType: 'matrix-grid',
    summary:
      'Reduces 8 recursive quadrant multiplications to 7 algebraic products M1..M7 for sub-cubic scaling.',
    complexity: {
      timeBest: 'O(n^2.81)',
      timeAverage: 'O(n^2.81)',
      timeWorst: 'O(n^2.81)',
      space: 'O(n²)',
    },
  },
  {
    id: 'P26',
    slug: 'find-duplicates-in-array',
    name: 'Find Duplicates in Array',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-Duplicates-in-Array.js',
    stageType: 'memory-cells',
    summary:
      'Builds a frequency map over array elements to extract repeated items and unique keys.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'P27',
    slug: 'remove-duplicates-in-string',
    name: 'Remove Duplicates in String',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-Duplicates-in-String.js',
    stageType: 'memory-cells',
    summary:
      'Streams characters through a Set filter, appending only unseen characters to the output.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(k)' },
  },
  {
    id: 'P28',
    slug: 'first-non-repeated-char',
    name: 'First Non-Repeated Character',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-First-Non-Repeated-Char.js',
    stageType: 'memory-cells',
    summary:
      'Tallies character frequencies in Pass 1 and locates the earliest character with count 1 in Pass 2.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(k)' },
  },
  {
    id: 'P29',
    slug: 'find-min-and-max',
    name: 'Find Min and Max in Array',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-Min-and-Max-in-Array.js',
    stageType: 'array-bars',
    summary:
      'Tracks running minimum floor and maximum ceiling watermarks across a single linear scan.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(1)' },
  },
  {
    id: 'P30',
    slug: 'find-missing-number',
    name: 'Find Missing Number',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-Missing-Number.js',
    stageType: 'memory-cells',
    summary:
      'Subtracts the running element sum from the Gauss series n(n+1)/2 to pinpoint the missing integer.',
    complexity: {
      timeBest: 'O(n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(n)',
    },
  },
  {
    id: 'P31',
    slug: 'find-most-repeated-word',
    name: 'Find Most Repeated Word',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-Most-Repeated-Word.js',
    stageType: 'memory-cells',
    summary:
      'Counts word occurrences into a map and identifies the highest-frequency leader token.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(u)' },
  },
  {
    id: 'P32',
    slug: 'find-pairs',
    name: 'Find Target-Sum Pairs (Two-Sum)',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/Find-Pairs.js',
    stageType: 'memory-cells',
    summary:
      'Probes a seen Set for target - num complements in a single O(n) pass to collect matching pairs.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'P33',
    slug: 'is-palindrome',
    name: 'Palindrome Verifier',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'repo',
    repoPath: 'Problems/isPalindrome.js',
    stageType: 'memory-cells',
    summary:
      'Normalizes alphanumeric characters and verifies forward vs mirrored symmetry across the string.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'P34',
    slug: 'longest-unique-substring',
    name: 'Longest Unique Substring (Sliding Window)',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'added',
    stageType: 'memory-cells',
    summary:
      'Expands and contracts an elastic [left..right] sliding window over unique characters.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(min(n, Σ))' },
  },
  {
    id: 'P35',
    slug: 'container-with-most-water',
    name: 'Container With Most Water (Two-Pointer)',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'added',
    stageType: 'array-bars',
    summary:
      'Converges left and right wall pointers inward from the shorter height to maximize trapped area.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(1)' },
  },
  {
    id: 'P36',
    slug: 'valid-parentheses',
    name: 'Valid Parentheses (Stack Matching)',
    category: 'arrays-hashing',
    subcategory: 'Hashing, Windows & Two-Pointers',
    source: 'added',
    stageType: 'linear-structure',
    summary:
      'Pushes opening brackets onto a LIFO stack and pops to validate matching closing pairs.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'P37',
    slug: 'factorial',
    name: 'Recursive Factorial',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    source: 'repo',
    repoPath: 'Problems/Factorial.js',
    stageType: 'call-stack',
    summary:
      'Pushes factorial(n) frames down to the base case 1 and unwinds multiplied return values.',
    complexity: { timeBest: 'O(n)', timeAverage: 'O(n)', timeWorst: 'O(n)', space: 'O(n)' },
  },
  {
    id: 'P38',
    slug: 'greatest-common-divisor',
    name: 'Greatest Common Divisor (GCD)',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    source: 'repo',
    repoPath: 'Problems/Greatest-Common-Divisor.js',
    stageType: 'memory-cells',
    summary:
      'Sweeps candidate divisors checking exact divisibility of n1 and n2 (with Euclidean modulo comparison).',
    complexity: {
      timeBest: 'O(log min(a,b))',
      timeAverage: 'O(min(a,b))',
      timeWorst: 'O(min(a,b))',
      space: 'O(1)',
    },
  },
  {
    id: 'P39',
    slug: 'extended-euclid',
    name: 'Extended Euclidean Algorithm',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    source: 'repo',
    repoPath: 'Problems/Extended-Euclid.js',
    stageType: 'call-stack',
    summary:
      'Computes gcd(a, b) and back-substitutes Bézout coefficients x, y satisfying ax + by = gcd.',
    complexity: {
      timeBest: 'O(1)',
      timeAverage: 'O(log min(a,b))',
      timeWorst: 'O(log min(a,b))',
      space: 'O(log min(a,b))',
    },
  },
  {
    id: 'P40',
    slug: 'is-prime',
    name: 'Primality Test (isPrime)',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    source: 'repo',
    repoPath: 'Problems/isPrime.js',
    stageType: 'memory-cells',
    summary:
      'Tests trial divisors with live modulo remainder gauge (plus √n bound optimization toggle).',
    complexity: { timeBest: 'O(1)', timeAverage: 'O(√n)', timeWorst: 'O(n)', space: 'O(1)' },
  },
  {
    id: 'P41',
    slug: 'sieve-of-eratosthenes',
    name: 'Sieve of Eratosthenes',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    source: 'added',
    stageType: 'matrix-grid',
    summary: 'Locks prime p in a 2..N matrix and eliminates multiples p², p²+p… in rhythmic waves.',
    complexity: {
      timeBest: 'O(n log log n)',
      timeAverage: 'O(n log log n)',
      timeWorst: 'O(n log log n)',
      space: 'O(n)',
    },
  },
  {
    id: 'P42',
    slug: 'n-queens',
    name: 'N-Queens Backtracking',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    source: 'added',
    stageType: 'chessboard',
    summary:
      'Places non-attacking queens row-by-row on an N×N board, pruning diagonal and column conflicts.',
    complexity: { timeBest: 'O(N!)', timeAverage: 'O(N!)', timeWorst: 'O(N!)', space: 'O(N²)' },
  },
];

const IMPLEMENTED_ALGORITHMS: Record<string, AlgorithmDefinition<unknown, StagePayload>> = {
  'bubble-sort': bubbleSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'insertion-sort': insertionSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'selection-sort': selectionSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'merge-sort': mergeSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'quick-sort': quickSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'heap-sort': heapSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'counting-sort': countingSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'radix-sort': radixSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'shell-sort': shellSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'linear-search': linearSearchDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'binary-search': binarySearchDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'jump-search': jumpSearchDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'interpolation-search': interpolationSearchDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'exponential-search': exponentialSearchDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'ternary-search': ternarySearchDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'breadth-first-search': bfsDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'depth-first-search-recursive': dfsRecursiveDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'depth-first-search-stack': dfsStackDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'a-star-search': aStarSearchDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'knuth-morris-pratt': kmpDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'rabin-karp': rabinKarpDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'z-algorithm': zAlgorithmDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'suffix-array-lcp': suffixAndLcpDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'boyer-moore': boyerMooreDefinition as AlgorithmDefinition<unknown, StagePayload>,
  stack: stackDefinition as AlgorithmDefinition<unknown, StagePayload>,
  queue: queueDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'binary-min-heap': binaryHeapDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'singly-linked-list': singlyLinkedListDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'doubly-linked-list': doublyLinkedListDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'binary-search-tree': bstDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'avl-tree': avlTreeDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'hash-table': hashTableDefinition as AlgorithmDefinition<unknown, StagePayload>,
  trie: trieDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'union-find': unionFindDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'bfs-shortest-path': bfsShortestPathDefinition as AlgorithmDefinition<unknown, StagePayload>,
  dijkstra: dijkstraDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'bellman-ford': bellmanFordDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'label-correcting': labelCorrectingDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'floyd-warshall': floydWarshallDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'kruskal-mst': kruskalDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'prim-mst': primDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'topological-sort': topologicalSortDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'fibonacci-dp': fibonacciDpDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'rod-cutting-dp': rodCuttingDpDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'rod-cutting-recursive': rodCuttingRecursiveDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'knapsack-01': knapsackDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'lcs-length': lcsLengthDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'longest-increasing-subsequence': longestIncreasingSubsequenceDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'matrix-chain-order': matrixChainOrderDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'optimal-bst': optimalBstDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'greedy-activity-selector': greedyActivitySelectorDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'huffman-coding': huffmanDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'epsilon-greedy': epsilonGreedyDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'closest-pair-of-points': closestPairOfPointsDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'maximum-subarray': findMaximumSubarrayDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'matrix-multiply': matrixMultiplyDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'square-matrix-multiply': squareMatrixMultiplyDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'square-matrix-multiply-recursive':
    squareMatrixMultiplyRecursiveDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'strassen-multiply': strassenDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'find-duplicates-in-array': findDuplicatesInArrayDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'remove-duplicates-in-string': removeDuplicatesInStringDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'first-non-repeated-char': firstNonRepeatedCharDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'find-min-and-max': findMinAndMaxDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'find-missing-number': findMissingNumberDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'find-most-repeated-word': findMostRepeatedWordDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'find-pairs': findPairsDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'is-palindrome': isPalindromeDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'longest-unique-substring': longestUniqueSubstringDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'container-with-most-water': containerWithMostWaterDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'valid-parentheses': validParenthesesDefinition as AlgorithmDefinition<unknown, StagePayload>,
  factorial: factorialDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'greatest-common-divisor': greatestCommonDivisorDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'extended-euclid': extendedEuclidDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'is-prime': isPrimeDefinition as AlgorithmDefinition<unknown, StagePayload>,
  'sieve-of-eratosthenes': sieveOfEratosthenesDefinition as AlgorithmDefinition<
    unknown,
    StagePayload
  >,
  'n-queens': nQueensDefinition as AlgorithmDefinition<unknown, StagePayload>,
};

const SEED_PARADIGMS: Record<string, AlgorithmParadigm> = {
  // Sorting
  S01: 'Comparison / Scan',
  S02: 'Comparison / Scan',
  S03: 'Comparison / Scan',
  S04: 'Divide & Conquer',
  S05: 'Divide & Conquer',
  S06: 'Data Structure',
  S07: 'Hashing & Sets',
  S08: 'Hashing & Sets',
  S09: 'Comparison / Scan',
  // Ordered Array Search
  A01: 'Comparison / Scan',
  A02: 'Interval Probe',
  A03: 'Interval Probe',
  A04: 'Interval Probe',
  A05: 'Interval Probe',
  A06: 'Divide & Conquer',
  // Graph Traversals & Heuristics
  G01: 'Graph Traversal',
  G02: 'Graph Traversal',
  G03: 'Graph Traversal',
  G04: 'Shortest Path / MST',
  // String Matching
  T01: 'String Automata',
  T02: 'Hashing & Sets',
  T03: 'String Automata',
  T04: 'String Automata',
  T05: 'String Automata',
  // Data Structures
  D01: 'Data Structure',
  D02: 'Data Structure',
  D03: 'Data Structure',
  D04: 'Data Structure',
  D05: 'Data Structure',
  D06: 'Data Structure',
  D07: 'Data Structure',
  D08: 'Hashing & Sets',
  D09: 'Data Structure',
  D10: 'Data Structure',
  // Graph Shortest Paths, MST & DAG
  P01: 'Shortest Path / MST',
  P02: 'Greedy',
  P03: 'Shortest Path / MST',
  P04: 'Shortest Path / MST',
  P05: 'Dynamic Programming',
  P06: 'Greedy',
  P07: 'Greedy',
  P08: 'Graph Traversal',
  // Dynamic Programming
  P09: 'Dynamic Programming',
  P10: 'Dynamic Programming',
  P11: 'Dynamic Programming',
  P12: 'Dynamic Programming',
  P13: 'Dynamic Programming',
  P14: 'Dynamic Programming',
  P15: 'Dynamic Programming',
  P16: 'Dynamic Programming',
  // Greedy & Bandits
  P17: 'Greedy',
  P18: 'Greedy',
  P19: 'Greedy',
  // Divide & Conquer & Matrix
  P20: 'Divide & Conquer',
  P21: 'Divide & Conquer',
  P22: 'Comparison / Scan',
  P23: 'Comparison / Scan',
  P24: 'Divide & Conquer',
  P25: 'Divide & Conquer',
  // Arrays, Hashing & Two-Pointers
  P26: 'Hashing & Sets',
  P27: 'Hashing & Sets',
  P28: 'Hashing & Sets',
  P29: 'Comparison / Scan',
  P30: 'Backtracking & Math',
  P31: 'Hashing & Sets',
  P32: 'Hashing & Sets',
  P33: 'Two-Pointers',
  P34: 'Sliding Window',
  P35: 'Two-Pointers',
  P36: 'Data Structure',
  // Backtracking, Recursion & Number Theory
  P37: 'Backtracking & Math',
  P38: 'Backtracking & Math',
  P39: 'Backtracking & Math',
  P40: 'Backtracking & Math',
  P41: 'Backtracking & Math',
  P42: 'Backtracking & Math',
};

const CATEGORY_ORDER_INDEX = new Map<AlgorithmCategoryId, number>(
  ALGORITHM_CATEGORIES.map((cat, idx) => [cat.id, idx])
);

const ORDERED_SEEDS: readonly CatalogSeed[] = [...CATALOG_SEEDS].sort(
  (a, b) =>
    (CATEGORY_ORDER_INDEX.get(a.category) ?? 99) - (CATEGORY_ORDER_INDEX.get(b.category) ?? 99)
);

export const ALGORITHM_REGISTRY: readonly AlgorithmDefinition<unknown, StagePayload>[] =
  ORDERED_SEEDS.map((seed) => {
    const paradigm = SEED_PARADIGMS[seed.id];
    const implemented = IMPLEMENTED_ALGORITHMS[seed.slug];
    if (implemented) {
      return {
        ...implemented,
        category: seed.category,
        subcategory: seed.subcategory,
        ...(paradigm ? { paradigm } : {}),
      };
    }
    const placeholder = createPlaceholderEntry(seed);
    return paradigm ? { ...placeholder, paradigm } : placeholder;
  });

export function getAlgorithmBySlug(
  slug: string
): AlgorithmDefinition<unknown, StagePayload> | undefined {
  return ALGORITHM_REGISTRY.find((entry) => entry.slug === slug);
}

export function getAlgorithmsByCategory(
  category: AlgorithmCategoryId
): readonly AlgorithmDefinition<unknown, StagePayload>[] {
  return ALGORITHM_REGISTRY.filter((entry) => entry.category === category);
}

export function searchAlgorithms(
  query: string,
  category?: AlgorithmCategoryId | 'all',
  paradigm?: AlgorithmParadigm | 'all'
): readonly AlgorithmDefinition<unknown, StagePayload>[] {
  const normalized = query.trim().toLowerCase();
  return ALGORITHM_REGISTRY.filter((entry) => {
    if (category && category !== 'all' && entry.category !== category) {
      return false;
    }
    if (paradigm && paradigm !== 'all' && entry.paradigm !== paradigm) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return (
      entry.name.toLowerCase().includes(normalized) ||
      entry.id.toLowerCase().includes(normalized) ||
      entry.slug.toLowerCase().includes(normalized) ||
      entry.subcategory.toLowerCase().includes(normalized) ||
      (entry.paradigm?.toLowerCase().includes(normalized) ?? false) ||
      (entry.repoPath?.toLowerCase().includes(normalized) ?? false)
    );
  });
}
