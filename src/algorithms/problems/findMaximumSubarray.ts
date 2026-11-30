import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  ArrayBarPayload,
  InputPreset,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type MaxSubarrayMode = 'divide-and-conquer' | 'kadane';

export interface MaxSubarrayInput {
  values: readonly number[];
  mode: MaxSubarrayMode;
}

const MAX_SUBARRAY_CODE = [
  '// Mode A: Divide & Conquer O(n log n)',
  'const findMaxCrossingSubarray = (arr, low, mid, high) => {',
  '  let leftSum = -Infinity, sum = 0, maxLeft = mid;',
  '  for (let i = mid; i >= low; i--) {',
  '    sum += arr[i];',
  '    if (sum > leftSum) { leftSum = sum; maxLeft = i; }',
  '  }',
  '  let rightSum = -Infinity, maxRight = mid + 1; sum = 0;',
  '  for (let j = mid + 1; j <= high; j++) {',
  '    sum += arr[j];',
  '    if (sum > rightSum) { rightSum = sum; maxRight = j; }',
  '  }',
  '  return { maxLeft, maxRight, sum: leftSum + rightSum };',
  '};',
  'const findMaximumSubarray = (arr, low, high) => {',
  '  if (low === high) return { maxLeft: low, maxRight: high, sum: arr[low] };',
  '  const mid = Math.floor((low + high) / 2);',
  '  const leftResult = findMaximumSubarray(arr, low, mid);',
  '  const rightResult = findMaximumSubarray(arr, mid + 1, high);',
  '  const crossResult = findMaxCrossingSubarray(arr, low, mid, high);',
  '  return bestOf(leftResult, rightResult, crossResult);',
  '};',
  '',
  '// Mode B: Kadane O(n) Linear Scan',
  'const kadaneMaxSubarray = (arr) => {',
  '  let curSum = arr[0], bestSum = arr[0], curStart = 0, bestL = 0, bestR = 0;',
  '  for (let i = 1; i < arr.length; i++) {',
  '    if (arr[i] > curSum + arr[i]) { curSum = arr[i]; curStart = i; }',
  '    else { curSum += arr[i]; }',
  '    if (curSum > bestSum) { bestSum = curSum; bestL = curStart; bestR = i; }',
  '  }',
  '  return { maxLeft: bestL, maxRight: bestR, sum: bestSum };',
  '};',
].join('\n');

const REPO_ARRAY = [-2, 1, -3, 4, -1, 2, 1, -5, 4];

const DEFAULT_INPUT: MaxSubarrayInput = {
  values: REPO_ARRAY,
  mode: 'divide-and-conquer',
};

const MAX_SUBARRAY_PRESETS: readonly InputPreset<MaxSubarrayInput>[] = [
  {
    id: 'repo-dnc',
    label: 'Divide & Conquer O(n log n) — Repo Sample',
    description: 'Finds [4, -1, 2, 1] (indices 3..6, sum = 6) recursively across midpoints.',
    data: { values: REPO_ARRAY, mode: 'divide-and-conquer' },
  },
  {
    id: 'repo-kadane',
    label: "Kadane's O(n) Scan — Repo Sample",
    description: 'Linear single-pass comparison resetting or extending the active window sum.',
    data: { values: REPO_ARRAY, mode: 'kadane' },
  },
  {
    id: 'crossing-winner',
    label: 'Crossing Midpoint Slice',
    description: 'Demonstrates a maximum slice [3..5] or [0..5] spanning right across the split.',
    data:
      [3, -1, 4, 5, -2, 6, -7, 2].length > 0
        ? { values: [3, -1, 4, 5, -2, 6, -7, 2], mode: 'divide-and-conquer' }
        : DEFAULT_INPUT,
  },
  {
    id: 'all-negative',
    label: 'All Negative Array',
    description: 'Handles strictly negative numbers properly, returning max = -2 instead of 0.',
    data: { values: [-8, -3, -6, -2, -5, -4], mode: 'divide-and-conquer' },
  },
];

export function parseMaxSubarrayInput(raw: string): MaxSubarrayInput | null {
  const [arrPart, modePart] = raw.split('|').map((s) => s.trim());
  const values = (arrPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (values.length < 2 || values.length > 16 || values.some((v) => !Number.isFinite(v))) {
    return null;
  }

  const mode: MaxSubarrayMode =
    modePart && modePart.toLowerCase().includes('kad') ? 'kadane' : 'divide-and-conquer';

  return { values, mode };
}

interface SubarrayResult {
  maxLeft: number;
  maxRight: number;
  sum: number;
}

export function generateMaxSubarraySteps(
  input: MaxSubarrayInput
): readonly VisualizationStep<ArrayBarPayload>[] {
  const arr = [...input.values];
  const n = arr.length;
  const steps: VisualizationStep<ArrayBarPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'array-bars', values: [] },
        highlights: {},
        activeLines: [15],
        explanation: 'Empty array has no non-empty subarray.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;
  let recursionDepth = 0;

  if (input.mode === 'kadane') {
    const runningSums = Array<number>(n).fill(0);
    let curSum = arr[0] ?? 0;
    let bestSum = curSum;
    let curStart = 0;
    let bestL = 0;
    let bestR = 0;
    runningSums[0] = curSum;
    arrayAccesses += 2;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: arr,
        auxiliaryValues: [curSum, bestSum, bestL, bestR],
        auxiliaryLabel: `Kadane: curSum=${curSum} | bestSum=${bestSum} [${bestL}..${bestR}]`,
      },
      highlights: { 0: 'found' },
      pointers: [
        { id: 'cur', label: 'cur', index: 0, tone: 'active' },
        { id: 'best', label: `best=${bestSum}`, index: 0, tone: 'found' },
      ],
      activeLines: [25, 26],
      explanation: `Initialize Kadane scan: curSum = bestSum = arr[0] = ${curSum}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    });

    for (let i = 1; i < n; i++) {
      const val = arr[i] ?? 0;
      arrayAccesses++;
      comparisons++;

      const startedFresh = val > curSum + val;
      if (startedFresh) {
        curSum = val;
        curStart = i;
      } else {
        curSum += val;
      }
      runningSums[i] = curSum;

      comparisons++;
      const newBest = curSum > bestSum;
      if (newBest) {
        bestSum = curSum;
        bestL = curStart;
        bestR = i;
      }

      const highlights: Record<number, SemanticVizState> = {};
      for (let k = 0; k < n; k++) {
        if (k >= bestL && k <= bestR) {
          highlights[k] = 'found';
        }
        if (k >= curStart && k < i) {
          highlights[k] = k >= bestL && k <= bestR ? 'found' : 'active';
        }
      }
      highlights[i] = newBest ? 'found' : 'compare';

      const pointers: PointerMarker[] = [
        { id: 'curStart', label: 'start', index: curStart, tone: 'active' },
        { id: 'i', label: `i=${i}`, index: i, tone: newBest ? 'found' : 'compare' },
      ];

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: arr,
          auxiliaryValues: runningSums.slice(0, i + 1),
          auxiliaryLabel: `Kadane: curSum=${curSum} [${curStart}..${i}] · Best=${bestSum} [${bestL}..${bestR}]`,
        },
        highlights,
        pointers,
        activeLines: startedFresh ? [28, 30] : [29, 30],
        explanation: `${startedFresh ? `Restart slice at i=${i} (${val} > extended sum)` : `Extend slice to i=${i} (curSum = ${curSum})`}.${newBest ? ` New global max = ${bestSum} on [${bestL}..${bestR}]!` : ''}`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: {
          type: newBest ? 'found' : 'compare',
          valueNorm: Math.max(0.1, Math.min(1, (curSum + 20) / 40)),
        },
      });
    }

    const finalHighlights: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) {
      finalHighlights[k] = k >= bestL && k <= bestR ? 'found' : 'eliminated';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: arr,
        auxiliaryValues: runningSums,
        auxiliaryLabel: `Kadane Result: sum = ${bestSum} on slice [${bestL}..${bestR}]`,
      },
      highlights: finalHighlights,
      pointers: [
        { id: 'bestL', label: 'L', index: bestL, tone: 'found' },
        { id: 'bestR', label: 'R', index: bestR, tone: 'found' },
      ],
      activeLines: [32],
      explanation: `Kadane complete in O(n)! Maximum subarray [${bestL}..${bestR}] = [${arr.slice(bestL, bestR + 1).join(', ')}] with sum = ${bestSum}.`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });

    return steps;
  }

  // Divide-and-Conquer mode
  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: arr,
      auxiliaryLabel: `Divide & Conquer: scanning [0..${n - 1}]`,
    },
    highlights: {},
    activeLines: [15],
    explanation: `Start Divide-and-Conquer Maximum Subarray on [${arr.join(', ')}].`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const makeScopeHighlights = (
    low: number,
    high: number,
    overrides: Record<number, SemanticVizState> = {}
  ): Record<number, SemanticVizState> => {
    const out: Record<number, SemanticVizState> = {};
    for (let k = 0; k < n; k++) {
      out[k] = overrides[k] ?? (k >= low && k <= high ? 'active' : 'eliminated');
    }
    return out;
  };

  const findCrossing = (low: number, mid: number, high: number): SubarrayResult => {
    let leftSum = -Infinity;
    let sum = 0;
    let maxLeft = mid;

    for (let i = mid; i >= low; i--) {
      const val = arr[i] ?? 0;
      sum += val;
      arrayAccesses++;
      comparisons++;
      const improved = sum > leftSum;
      if (improved) {
        leftSum = sum;
        maxLeft = i;
      }

      const ov: Record<number, SemanticVizState> = { [mid]: 'pivot' };
      for (let x = maxLeft; x <= mid; x++) {
        ov[x] = 'found';
      }
      ov[i] = improved ? 'found' : 'compare';

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: arr,
          auxiliaryValues: [leftSum, maxLeft, mid],
          auxiliaryLabel: `Crossing Left [${low}..${mid}]: curSum=${sum}, bestLeftSum=${leftSum}`,
        },
        highlights: makeScopeHighlights(low, high, ov),
        pointers: [
          { id: 'mid', label: 'mid', index: mid, tone: 'pivot' },
          { id: 'i', label: 'i', index: i, tone: improved ? 'found' : 'compare' },
        ],
        activeLines: improved ? [4, 5, 6] : [4, 5],
        explanation: `Cross-left scan i=${i}: running sum = ${sum}; best left prefix sum = ${leftSum} starting at ${maxLeft}.`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          steps: stepId,
          recursionDepth,
        }),
        soundEvent: { type: improved ? 'found' : 'compare', valueNorm: 0.45 },
      });
    }

    let rightSum = -Infinity;
    sum = 0;
    let maxRight = mid + 1;

    for (let j = mid + 1; j <= high; j++) {
      const val = arr[j] ?? 0;
      sum += val;
      arrayAccesses++;
      comparisons++;
      const improved = sum > rightSum;
      if (improved) {
        rightSum = sum;
        maxRight = j;
      }

      const ov: Record<number, SemanticVizState> = { [mid]: 'pivot' };
      for (let x = maxLeft; x <= mid; x++) {
        ov[x] = 'found';
      }
      for (let x = mid + 1; x <= maxRight; x++) {
        ov[x] = 'found';
      }
      ov[j] = improved ? 'found' : 'compare';

      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: arr,
          auxiliaryValues: [leftSum, rightSum, leftSum + rightSum],
          auxiliaryLabel: `Crossing Right [${mid + 1}..${high}]: bestLeft=${leftSum}, bestRight=${rightSum}, cross=${leftSum + rightSum}`,
        },
        highlights: makeScopeHighlights(low, high, ov),
        pointers: [
          { id: 'maxL', label: 'L*', index: maxLeft, tone: 'found' },
          { id: 'j', label: 'j', index: j, tone: improved ? 'found' : 'compare' },
        ],
        activeLines: improved ? [9, 10, 11] : [9, 10],
        explanation: `Cross-right scan j=${j}: running sum = ${sum}; best right sum = ${rightSum} ending at ${maxRight} (combined cross = ${leftSum + rightSum}).`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          steps: stepId,
          recursionDepth,
        }),
        soundEvent: { type: improved ? 'found' : 'compare', valueNorm: 0.6 },
      });
    }

    return { maxLeft, maxRight, sum: leftSum + rightSum };
  };

  const solve = (low: number, high: number): SubarrayResult => {
    recursionDepth++;
    if (low === high) {
      const val = arr[low] ?? 0;
      arrayAccesses++;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'array-bars',
          values: arr,
          auxiliaryValues: [val],
          auxiliaryLabel: `Base Leaf [${low}]: sum = ${val}`,
        },
        highlights: makeScopeHighlights(low, high, { [low]: 'found' }),
        pointers: [{ id: 'leaf', label: `[${low}]=${val}`, index: low, tone: 'found' }],
        activeLines: [16],
        explanation: `Base case low === high === ${low}: single-element subarray sum = ${val}.`,
        metrics: createMetricSnapshot({
          comparisons,
          arrayAccesses,
          steps: stepId,
          recursionDepth,
        }),
      });
      recursionDepth--;
      return { maxLeft: low, maxRight: high, sum: val };
    }

    const mid = Math.floor((low + high) / 2);
    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: arr,
        auxiliaryLabel: `Split [${low}..${high}] at mid = ${mid}`,
      },
      highlights: makeScopeHighlights(low, high, { [mid]: 'pivot' }),
      pointers: [
        { id: 'low', label: 'low', index: low, tone: 'active' },
        { id: 'mid', label: 'mid', index: mid, tone: 'pivot' },
        { id: 'high', label: 'high', index: high, tone: 'active' },
      ],
      activeLines: [17, 18, 19],
      explanation: `Split range [${low}..${high}] around mid = ${mid} into [${low}..${mid}] and [${mid + 1}..${high}].`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId, recursionDepth }),
    });

    const leftRes = solve(low, mid);
    const rightRes = solve(mid + 1, high);
    const crossRes = findCrossing(low, mid, high);

    comparisons += 2;
    let winner = crossRes;
    let winnerTag = 'Cross';
    if (leftRes.sum >= rightRes.sum && leftRes.sum >= crossRes.sum) {
      winner = leftRes;
      winnerTag = 'Left';
    } else if (rightRes.sum >= leftRes.sum && rightRes.sum >= crossRes.sum) {
      winner = rightRes;
      winnerTag = 'Right';
    }

    const ov: Record<number, SemanticVizState> = {};
    for (let k = winner.maxLeft; k <= winner.maxRight; k++) {
      ov[k] = 'found';
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'array-bars',
        values: arr,
        auxiliaryValues: [leftRes.sum, rightRes.sum, crossRes.sum],
        auxiliaryLabel: `Compare [${low}..${high}]: Left=${leftRes.sum}, Right=${rightRes.sum}, Cross=${crossRes.sum} → ${winnerTag}`,
      },
      highlights: makeScopeHighlights(low, high, ov),
      pointers: [
        { id: 'winL', label: 'L*', index: winner.maxLeft, tone: 'found' },
        { id: 'winR', label: 'R*', index: winner.maxRight, tone: 'found' },
      ],
      activeLines: [21],
      explanation: `Merge [${low}..${high}]: max(Left=${leftRes.sum}, Right=${rightRes.sum}, Cross=${crossRes.sum}) → ${winnerTag} wins with sum = ${winner.sum} on [${winner.maxLeft}..${winner.maxRight}].`,
      metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId, recursionDepth }),
      soundEvent: { type: 'found', valueNorm: 0.75 },
    });

    recursionDepth--;
    return winner;
  };

  const finalRes = solve(0, n - 1);
  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let k = 0; k < n; k++) {
    finalHighlights[k] = k >= finalRes.maxLeft && k <= finalRes.maxRight ? 'found' : 'eliminated';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'array-bars',
      values: arr,
      auxiliaryValues: arr.slice(finalRes.maxLeft, finalRes.maxRight + 1),
      auxiliaryLabel: `Maximum Subarray [${finalRes.maxLeft}..${finalRes.maxRight}] · Total Sum = ${finalRes.sum}`,
    },
    highlights: finalHighlights,
    pointers: [
      { id: 'bestL', label: 'maxLeft', index: finalRes.maxLeft, tone: 'found' },
      { id: 'bestR', label: 'maxRight', index: finalRes.maxRight, tone: 'found' },
    ],
    activeLines: [21],
    explanation: `Complete! Maximum subarray is [${finalRes.maxLeft}..${finalRes.maxRight}] = [${arr.slice(finalRes.maxLeft, finalRes.maxRight + 1).join(', ')}] with sum = ${finalRes.sum}.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId, recursionDepth: 0 }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const findMaximumSubarrayDefinition: AlgorithmDefinition<MaxSubarrayInput, ArrayBarPayload> =
  {
    id: 'P21',
    slug: 'maximum-subarray',
    name: 'Maximum Subarray',
    category: 'divide-and-conquer',
    subcategory: 'Divide & Conquer & Matrix Algebra',
    paradigm: 'Divide & Conquer',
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
    code: MAX_SUBARRAY_CODE,
    defaultInput: DEFAULT_INPUT,
    presets: MAX_SUBARRAY_PRESETS,
    parseCustomInput: parseMaxSubarrayInput,
    createRandomInput: (): MaxSubarrayInput => ({
      values: Array.from({ length: 9 }, () => Math.floor(Math.random() * 19) - 7),
      mode: Math.random() < 0.5 ? 'divide-and-conquer' : 'kadane',
    }),
    interactiveOps: [
      {
        id: 'mode-dnc',
        label: 'Mode: Divide & Conquer',
        variant: 'primary',
        apply: (current) => ({ ...current, mode: 'divide-and-conquer' }),
      },
      {
        id: 'mode-kadane',
        label: 'Mode: Kadane O(n)',
        variant: 'outline',
        apply: (current) => ({ ...current, mode: 'kadane' }),
      },
    ],
    generateSteps: generateMaxSubarraySteps,
  };
