import {
  parseRodCuttingCustomInput,
  type RodCuttingInput,
} from '@/algorithms/problems/rodCuttingDp';
import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  CallStackFrame,
  CallStackPayload,
  VisualizationStep,
} from '@/types/visualization';

const ROD_CUTTING_RECURSIVE_CODE = [
  'const rodCuttingRecursive = (prices, n, memo = {}) => {',
  '  if (n === 0) return 0;',
  '  if (memo[n] !== undefined) return memo[n];',
  '',
  '  let max = -Infinity;',
  '  for (let i = 1; i <= n; i++) {',
  '    max = Math.max(max, prices[i - 1] + rodCuttingRecursive(prices, n - i, memo));',
  '  }',
  '',
  '  memo[n] = max;',
  '  return memo[n];',
  '};',
].join('\n');

const DEFAULT_INPUT: RodCuttingInput = {
  prices: [2, 5, 7, 8],
  length: 4,
};

export function generateRodCuttingRecursiveSteps(
  input: RodCuttingInput
): readonly VisualizationStep<CallStackPayload>[] {
  const n = Math.max(1, Math.min(6, input.length, input.prices.length));
  const prices = input.prices.slice(0, n);
  const steps: VisualizationStep<CallStackPayload>[] = [];

  const memo: Record<string, number | string> = {};
  const activeFrames: CallStackFrame[] = [];
  let frameUid = 0;
  let comparisons = 0;
  let memoHits = 0;
  let stepId = 0;

  const cloneMemo = (): Record<string, number | string> => ({ ...memo });

  steps.push({
    id: stepId++,
    payload: {
      kind: 'call-stack',
      frames: [],
      memoTable: {},
      outputSummary: `prices = [${prices.join(', ')}], n = ${n}`,
    },
    highlights: {},
    activeLines: [1],
    explanation: `Start top-down Rod Cutting for length n = ${n} with empty memoization cache.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  function solve(rem: number, depth: number): number {
    const id = `rc-${frameUid++}`;
    const frame: CallStackFrame = {
      id,
      call: 'rodCutting',
      args: `n=${rem}`,
      state: 'active',
      depth,
    };
    activeFrames.push(frame);

    if (rem === 0) {
      frame.state = 'sorted';
      frame.returnValue = '0';
      steps.push({
        id: stepId++,
        payload: {
          kind: 'call-stack',
          frames: activeFrames.map((f) => ({ ...f })),
          memoTable: cloneMemo(),
          outputSummary: `Base case n=0 → 0`,
        },
        highlights: {},
        activeLines: [2],
        explanation: `Call depth ${depth}: rodCutting(0) hits base case → return 0.`,
        metrics: createMetricSnapshot({ comparisons, recursionDepth: depth, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: 0.15 },
      });
      activeFrames.pop();
      return 0;
    }

    const cacheKey = `n=${rem}`;
    const cached = memo[cacheKey];
    comparisons++;
    if (typeof cached === 'number') {
      memoHits++;
      frame.state = 'found';
      frame.returnValue = `cache ${cached}`;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'call-stack',
          frames: activeFrames.map((f) => ({ ...f })),
          memoTable: cloneMemo(),
          outputSummary: `Memo hit #${memoHits}: memo[${rem}] = ${cached}`,
        },
        highlights: {},
        activeLines: [3],
        explanation: `Memo Cache HIT at depth ${depth}! rodCutting(${rem}) already cached as ${cached} — skip O(${rem}) subtree.`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps: memoHits,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'found', valueNorm: 0.9 },
      });
      activeFrames.pop();
      return cached;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'call-stack',
        frames: activeFrames.map((f) => ({ ...f })),
        memoTable: cloneMemo(),
        outputSummary: `Cache miss for n=${rem}; trying cuts 1..${rem}`,
      },
      highlights: {},
      activeLines: [5, 6],
      explanation: `Enter rodCutting(${rem}) at depth ${depth}: test first-piece cuts i = 1..${rem}.`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps: memoHits,
        recursionDepth: depth,
        steps: stepId,
      }),
    });

    let maxVal = -Infinity;
    for (let i = 1; i <= rem; i++) {
      frame.state = 'compare';
      const sub = solve(rem - i, depth + 1);
      const piecePrice = prices[i - 1] ?? 0;
      const total = piecePrice + sub;
      comparisons++;
      if (total > maxVal) {
        maxVal = total;
      }

      frame.state = 'active';
      frame.returnValue = `best=${maxVal}`;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'call-stack',
          frames: activeFrames.map((f) => ({ ...f })),
          memoTable: cloneMemo(),
          outputSummary: `n=${rem}, cut=${i}: p[${i - 1}](${piecePrice}) + sub(${sub}) = ${total}`,
        },
        highlights: {},
        activeLines: [7],
        explanation: `At rodCutting(${rem}), cut length ${i} yields ${piecePrice} + ${sub} = ${total} (best = ${maxVal}).`,
        metrics: createMetricSnapshot({
          comparisons,
          swaps: memoHits,
          recursionDepth: depth,
          steps: stepId,
        }),
        soundEvent: { type: 'compare', valueNorm: rem / n },
      });
    }

    memo[cacheKey] = maxVal;
    frame.state = 'found';
    frame.returnValue = `${maxVal}`;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'call-stack',
        frames: activeFrames.map((f) => ({ ...f })),
        memoTable: cloneMemo(),
        outputSummary: `Memoized memo[${rem}] = ${maxVal}`,
      },
      highlights: {},
      activeLines: [10, 11],
      explanation: `Store memo[${rem}] = ${maxVal} and return ${maxVal} up from depth ${depth}.`,
      metrics: createMetricSnapshot({
        comparisons,
        swaps: memoHits,
        recursionDepth: depth,
        steps: stepId,
      }),
      soundEvent: { type: 'swap', valueNorm: rem / n },
    });

    activeFrames.pop();
    return maxVal;
  }

  const answer = solve(n, 1);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'call-stack',
      frames: [],
      memoTable: cloneMemo(),
      outputSummary: `Max profit(n=${n}) = ${answer} (${memoHits} memo cache hits)`,
    },
    highlights: {},
    activeLines: [11],
    explanation: `Top-down Memoized Rod Cutting complete! Result = ${answer} with ${memoHits} overlapping subproblems served from cache.`,
    metrics: createMetricSnapshot({
      comparisons,
      swaps: memoHits,
      recursionDepth: 0,
      steps: stepId,
    }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const rodCuttingRecursiveDefinition: AlgorithmDefinition<RodCuttingInput, CallStackPayload> =
  {
    id: 'P11',
    slug: 'rod-cutting-recursive',
    name: 'Rod Cutting (Memoized Top-Down)',
    category: 'dynamic-programming',
    subcategory: 'Dynamic Programming',
    source: 'repo',
    repoPath: 'Problems/Rod-Cutting-Recursive.js',
    stageType: 'call-stack',
    summary: 'Explores recursive rod splits top-down while caching subproblem profits in memo[n].',
    complexity: {
      timeBest: 'O(n²)',
      timeAverage: 'O(n²)',
      timeWorst: 'O(n²)',
      space: 'O(n)',
    },
    code: ROD_CUTTING_RECURSIVE_CODE,
    defaultInput: DEFAULT_INPUT,
    presets: [
      {
        id: 'repo-sample',
        label: 'Repo Sample (n=4, [2,5,7,8])',
        description: 'Default prices from Problems/Rod-Cutting-Recursive.js yielding 10.',
        data: DEFAULT_INPUT,
      },
      {
        id: 'length-5',
        label: 'Cache Reuse Showcase (n=5)',
        description: 'Demonstrates 10+ memo cache hits trimming the recursion tree cleanly.',
        data: { prices: [1, 5, 8, 9, 10], length: 5 },
      },
      {
        id: 'length-3',
        label: 'Compact Trace (n=3)',
        description: 'Fast 3-length call tree ideal for inspecting every stack frame unwind.',
        data: { prices: [2, 5, 7], length: 3 },
      },
      {
        id: 'steep-tail',
        label: 'Steep Tail Value (n=5)',
        description: 'End-weighted price table [2,3,7,8,12] yielding max profit 12.',
        data: { prices: [2, 3, 7, 8, 12], length: 5 },
      },
    ],
    parseCustomInput: (raw) => {
      const parsed = parseRodCuttingCustomInput(raw);
      if (!parsed || parsed.length > 6) return null;
      return parsed;
    },
    createRandomInput: (): RodCuttingInput => {
      const length = 4;
      let prev = 1;
      const prices = Array.from({ length }, () => {
        prev += Math.floor(Math.random() * 4) + 1;
        return prev;
      });
      return { prices, length };
    },
    generateSteps: generateRodCuttingRecursiveSteps,
  };
