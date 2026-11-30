import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type MissingNumberInput = readonly number[];

const FIND_MISSING_CODE = [
  'const findMissingNum = (arr) => {',
  '  const n = arr.length + 1;',
  '  const totalSum = (n * (n + 1)) / 2;',
  '  const actualSum = arr.reduce((sum, num) => sum + num, 0);',
  '  const missingNum = totalSum - actualSum;',
  '  const sortedArr = [...arr].sort((a, b) => a - b);',
  '  let missingIndex = sortedArr.findIndex((num) => num > missingNum);',
  '  if (missingIndex === -1) missingIndex = arr.length;',
  '  return { missingNum, missingIndex };',
  '};',
].join('\n');

const REPO_SAMPLE: MissingNumberInput = [1, 2, 3, 4, 5, 6, 7, 8, 10];

const PRESETS: readonly InputPreset<MissingNumberInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample ([1..8, 10] → missing 9)',
    description: 'Exact array from Find-Missing-Number.js: Gauss sum 55 - actual 46 = 9.',
    data: REPO_SAMPLE,
  },
  {
    id: 'unsorted-permutation',
    label: 'Shuffled 1..7 ([6, 1, 4, 2, 7, 5] → missing 3)',
    description:
      'Gauss sum works identically regardless of input order; sorted check finds gap index 2.',
    data: [6, 1, 4, 2, 7, 5],
  },
  {
    id: 'missing-first',
    label: 'Missing Boundary ([2, 3, 4, 5, 6] → missing 1)',
    description: 'Highlights index 0 gap when the smallest number 1 is absent.',
    data: [2, 3, 4, 5, 6],
  },
];

export function parseMissingNumberInput(raw: string): MissingNumberInput | null {
  const nums = raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (nums.length < 2 || nums.length > 14 || nums.some((v) => !Number.isInteger(v) || v < 1)) {
    return null;
  }
  const n = nums.length + 1;
  const uniq = new Set(nums);
  if (uniq.size !== nums.length || nums.some((v) => v > n)) {
    return null;
  }
  return nums;
}

export function createRandomMissingNumberInput(): MissingNumberInput {
  const n = 8;
  const omit = Math.floor(Math.random() * n) + 1;
  const arr = Array.from({ length: n }, (_, i) => i + 1).filter((v) => v !== omit);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function generateMissingNumberSteps(
  input: MissingNumberInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const arr = [...input];
  const n = arr.length + 1;
  const totalSum = (n * (n + 1)) / 2;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: arr,
      secondaryCells: [`n=${n}`, `n(n+1)/2=${totalSum}`],
      secondaryLabel: 'Gauss Expected Sum vs Running Actual Sum',
      annotations: {
        ExpectedN: `1..${n}`,
        GaussSum: totalSum,
        ActualSum: 0,
      },
    },
    highlights: {},
    activeLines: [2, 3],
    explanation: `Expected range 1..${n} (n = ${n}). Gauss formula gives totalSum = ${n}·${n + 1}/2 = ${totalSum}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  let actualSum = 0;
  const partialSums: string[] = [];

  for (let i = 0; i < arr.length; i++) {
    const num = arr[i]!;
    actualSum += num;
    arrayAccesses++;
    partialSums.push(`+${num}→${actualSum}`);

    const highlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < i; k++) highlights[k] = 'sorted';
    highlights[i] = 'active';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: arr,
        secondaryCells: partialSums.slice(-6),
        secondaryLabel: `Reduce Prefix Sums (${actualSum} / ${totalSum})`,
        annotations: {
          GaussSum: totalSum,
          ActualSum: actualSum,
          RemainingDiff: totalSum - actualSum,
        },
      },
      highlights,
      pointers: [{ id: 'i', label: `sum=${actualSum}`, index: i, tone: 'active' }],
      activeLines: [4],
      explanation: `Accumulate arr[${i}] = ${num}: actualSum = ${actualSum}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'compare', valueNorm: (i + 1) / Math.max(1, arr.length) },
    });
  }

  const missingNum = totalSum - actualSum;
  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: arr,
      target: missingNum,
      secondaryCells: [`totalSum=${totalSum}`, `actualSum=${actualSum}`, `diff=${missingNum}`],
      secondaryLabel: 'Arithmetic Subtraction: totalSum - actualSum',
      annotations: {
        GaussSum: totalSum,
        ActualSum: actualSum,
        MissingNum: missingNum,
      },
    },
    highlights: Object.fromEntries(arr.map((_, idx) => [idx, 'sorted' as SemanticVizState])),
    activeLines: [5],
    explanation: `Compute missingNum = ${totalSum} - ${actualSum} = ${missingNum}! Now sort a copy to locate its missingIndex.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'found', valueNorm: 0.78 },
  });

  const sortedArr = [...arr].sort((a, b) => a - b);
  let missingIndex = sortedArr.findIndex((num) => {
    comparisons++;
    return num > missingNum;
  });
  if (missingIndex === -1) missingIndex = arr.length;

  const revealedCells: (number | string)[] = [
    ...sortedArr.slice(0, missingIndex),
    `[${missingNum}]`,
    ...sortedArr.slice(missingIndex),
  ];

  const gapHighlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < revealedCells.length; idx++) {
    gapHighlights[idx] = idx === missingIndex ? 'found' : 'sorted';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: revealedCells,
      target: missingNum,
      secondaryCells: [`missingNum=${missingNum}`, `missingIndex=${missingIndex}`],
      secondaryLabel: 'Sorted Sequence with Missing Gap Revealed',
      annotations: {
        Status: 'Complete',
        MissingNum: missingNum,
        MissingIndex: missingIndex,
      },
    },
    highlights: gapHighlights,
    pointers: [{ id: 'gap', label: `missing=${missingNum}`, index: missingIndex, tone: 'found' }],
    activeLines: [6, 7, 8, 9],
    explanation: `Complete! Sorted view reveals ${missingNum} belongs at missingIndex = ${missingIndex}.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const findMissingNumberDefinition: AlgorithmDefinition<
  MissingNumberInput,
  MemoryCellPayload
> = {
  id: 'P30',
  slug: 'find-missing-number',
  name: 'Find Missing Number',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Backtracking & Math',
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
  code: FIND_MISSING_CODE,
  defaultInput: REPO_SAMPLE,
  presets: PRESETS,
  parseCustomInput: parseMissingNumberInput,
  createRandomInput: createRandomMissingNumberInput,
  generateSteps: generateMissingNumberSteps,
};
