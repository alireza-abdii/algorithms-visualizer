import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface FibonacciInput {
  n: number;
}

const FIBONACCI_CODE = [
  'const fibonacci = (n) => {',
  '  if (n <= 1) return n;',
  '',
  '  const dp = Array(n + 1).fill(0);',
  '  dp[0] = 0;',
  '  dp[1] = 1;',
  '',
  '  for (let i = 2; i <= n; i++) {',
  '    dp[i] = dp[i - 1] + dp[i - 2];',
  '  }',
  '',
  '  return dp[n];',
  '};',
].join('\n');

const DEFAULT_INPUT: FibonacciInput = { n: 10 };

export function parseFibonacciCustomInput(raw: string): FibonacciInput | null {
  const num = Number(raw.trim());
  if (!Number.isInteger(num) || num < 0 || num > 18) {
    return null;
  }
  return { n: num };
}

export function generateFibonacciSteps(
  input: FibonacciInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const n = Math.max(0, Math.min(18, Math.round(input.n)));
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  if (n <= 1) {
    return [
      {
        id: 0,
        payload: {
          kind: 'memory-cells',
          cells: [n],
          target: `F(${n})`,
          annotations: { result: n, baseCase: 'n <= 1' },
        },
        highlights: { 0: 'found' },
        activeLines: [2],
        explanation: `Base case n = ${n} <= 1 — return ${n} immediately.`,
        metrics: createMetricSnapshot({ steps: 1 }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      },
    ];
  }

  const dp: (number | string)[] = Array<number | string>(n + 1).fill('·');
  let arrayAccesses = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...dp],
      target: `F(${n})`,
      annotations: { size: n + 1, status: 'allocated' },
    },
    highlights: {},
    activeLines: [4],
    explanation: `Allocate tabulation strip dp[0..${n}] of length ${n + 1}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  dp[0] = 0;
  dp[1] = 1;
  arrayAccesses += 2;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...dp],
      target: `F(${n})`,
      windowRange: [0, 1],
      annotations: { 'dp[0]': 0, 'dp[1]': 1 },
    },
    highlights: { 0: 'sorted', 1: 'sorted' },
    pointers: [
      { id: 'f0', label: 'dp[0]', index: 0, tone: 'sorted' },
      { id: 'f1', label: 'dp[1]', index: 1, tone: 'sorted' },
    ],
    activeLines: [5, 6],
    explanation: 'Seed base cases dp[0] = 0 and dp[1] = 1.',
    metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
    soundEvent: { type: 'swap', valueNorm: 0.15 },
  });

  for (let i = 2; i <= n; i++) {
    const a = Number(dp[i - 2]);
    const b = Number(dp[i - 1]);
    const sum = a + b;
    dp[i] = sum;
    arrayAccesses += 3;

    const highlights: Record<number, SemanticVizState> = {};
    for (let s = 0; s < i - 2; s++) highlights[s] = 'sorted';
    highlights[i - 2] = 'active';
    highlights[i - 1] = 'pivot';
    highlights[i] = 'found';

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [...dp],
        target: `F(${n})`,
        windowRange: [i - 2, i],
        annotations: {
          i,
          transition: `${b} + ${a} = ${sum}`,
        },
      },
      highlights,
      pointers: [
        { id: 'p2', label: 'i-2', index: i - 2, tone: 'active' },
        { id: 'p1', label: 'i-1', index: i - 1, tone: 'pivot' },
        { id: 'cur', label: `dp[${i}]`, index: i, tone: 'found' },
      ],
      activeLines: [8, 9],
      explanation: `Fill dp[${i}] = dp[${i - 1}] (${b}) + dp[${i - 2}] (${a}) = ${sum}.`,
      metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
      soundEvent: { type: 'found', valueNorm: i / n },
    });
  }

  const finalHighlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < n; idx++) finalHighlights[idx] = 'sorted';
  finalHighlights[n] = 'found';

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...dp],
      target: `F(${n})`,
      annotations: { answer: Number(dp[n]), totalSteps: n - 1 },
    },
    highlights: finalHighlights,
    pointers: [{ id: 'ans', label: `F(${n})`, index: n, tone: 'found' }],
    activeLines: [12],
    explanation: `Tabulation complete! Return dp[${n}] = ${dp[n]} in O(${n}) time.`,
    metrics: createMetricSnapshot({ arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const fibonacciDpDefinition: AlgorithmDefinition<FibonacciInput, MemoryCellPayload> = {
  id: 'P09',
  slug: 'fibonacci-dp',
  name: 'Fibonacci DP Tabulation',
  category: 'dynamic-programming',
  subcategory: 'Dynamic Programming',
  source: 'repo',
  repoPath: 'Problems/Fibonacci.js',
  stageType: 'memory-cells',
  summary:
    'Fills bottom-up dp[0..n] cells iteratively by summing the two preceding state values.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: FIBONACCI_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-default',
      label: 'Repo Default (n = 10 → 55)',
      description: 'Computes fibonacci(10) = 55 across 11 DP cells.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'medium-8',
      label: 'Medium Sequence (n = 8 → 21)',
      description: 'Quick 9-cell bottom-up trace ending at F(8) = 21.',
      data: { n: 8 },
    },
    {
      id: 'large-14',
      label: 'Larger Tabulation (n = 14 → 377)',
      description: 'Shows rapid exponential growth in F(n) over O(n) linear work.',
      data: { n: 14 },
    },
    {
      id: 'base-case',
      label: 'Base Case (n = 1 → 1)',
      description: 'Immediate early return when n <= 1.',
      data: { n: 1 },
    },
  ],
  parseCustomInput: parseFibonacciCustomInput,
  createRandomInput: (): FibonacciInput => ({
    n: Math.floor(Math.random() * 11) + 5,
  }),
  generateSteps: generateFibonacciSteps,
};
