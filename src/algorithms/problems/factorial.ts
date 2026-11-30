import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  CallStackFrame,
  CallStackPayload,
  InputPreset,
  VisualizationStep,
} from '@/types/visualization';

const FACTORIAL_CODE = [
  'const factorial = (n) => {',
  '  if (n === 0 || n === 1) {',
  '    return 1;',
  '  } else {',
  '    return n * factorial(n - 1);',
  '  }',
  '};',
  '',
  'factorial(6); // 720',
].join('\n');

const PRESETS: readonly InputPreset<number>[] = [
  {
    id: 'repo-6',
    label: 'Repo Sample (factorial(6) = 720)',
    description: 'Exact test case from Problems/Factorial.js unwinding 1 → 2 → 6 → 24 → 120 → 720.',
    data: 6,
  },
  {
    id: 'small-5',
    label: 'n = 5 (5! = 120)',
    description: 'Compact 5-frame recursion down to base case 1.',
    data: 5,
  },
  {
    id: 'larger-8',
    label: 'n = 8 (8! = 40,320)',
    description: 'Deeper call stack illustrating rapid factorial growth.',
    data: 8,
  },
  {
    id: 'base-0',
    label: 'Base Case (n = 0 → 1)',
    description: 'Immediate base-case return without recursive descent.',
    data: 0,
  },
];

export function parseFactorialInput(raw: string): number | null {
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < 0 || n > 10) {
    return null;
  }
  return n;
}

export function createRandomFactorialInput(): number {
  return Math.floor(Math.random() * 6) + 3;
}

export function generateFactorialSteps(
  input: number
): readonly VisualizationStep<CallStackPayload>[] {
  const n = Math.max(0, Math.min(10, Math.floor(input)));
  const steps: VisualizationStep<CallStackPayload>[] = [];
  const stack: CallStackFrame[] = [];
  const memo: Record<string, number | string> = {};

  let comparisons = 0;
  let stepId = 0;

  const cloneFrames = (): CallStackFrame[] => stack.map((f) => ({ ...f }));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'call-stack',
      frames: [],
      outputSummary: `Compute factorial(${n}) via recursive call stack`,
    },
    highlights: {},
    activeLines: [1, 9],
    explanation: `Invoke factorial(${n}). Each recursive call pushes a stack frame until base case n ≤ 1.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const recurse = (k: number, depth: number): number => {
    const frame: CallStackFrame = {
      id: `fact-${k}-${depth}`,
      call: 'factorial',
      args: `n=${k}`,
      state: 'active',
      depth,
    };

    stack.forEach((f) => {
      f.state = 'default';
    });
    stack.push(frame);

    comparisons++;
    const isBase = k === 0 || k === 1;

    if (isBase) {
      frame.state = 'found';
      frame.returnValue = '1';
      memo[`${k}!`] = 1;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'call-stack',
          frames: cloneFrames(),
          memoTable: { ...memo },
          outputSummary: `Base case factorial(${k}) returns 1 — begin unwinding`,
        },
        highlights: {},
        activeLines: [2, 3],
        explanation: `Base case reached: n === ${k} → factorial(${k}) returns 1.`,
        metrics: createMetricSnapshot({
          comparisons,
          steps: stepId,
          recursionDepth: stack.length,
        }),
        soundEvent: { type: 'found', valueNorm: 0.45 },
      });

      stack.pop();
      return 1;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'call-stack',
        frames: cloneFrames(),
        ...(Object.keys(memo).length > 0 ? { memoTable: { ...memo } } : {}),
        outputSummary: `Push factorial(${k}) → waiting on ${k} × factorial(${k - 1})`,
      },
      highlights: {},
      activeLines: [5],
      explanation: `n = ${k} > 1: push frame factorial(${k}) and call factorial(${k - 1}).`,
      metrics: createMetricSnapshot({
        comparisons,
        steps: stepId,
        recursionDepth: stack.length,
      }),
      soundEvent: { type: 'compare', valueNorm: Math.min(1, (n - k + 1) / Math.max(1, n)) },
    });

    const sub = recurse(k - 1, depth + 1);
    const product = k * sub;
    frame.state = 'found';
    frame.returnValue = `${k} × ${sub} = ${product}`;
    memo[`${k}!`] = product;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'call-stack',
        frames: cloneFrames(),
        memoTable: { ...memo },
        outputSummary: `Unwind: factorial(${k}) = ${k} × ${sub} = ${product}`,
      },
      highlights: {},
      activeLines: [5],
      explanation: `Multiply return value: factorial(${k}) = ${k} × factorial(${k - 1}) = ${k} × ${sub} = ${product}.`,
      metrics: createMetricSnapshot({
        comparisons,
        steps: stepId,
        recursionDepth: stack.length,
      }),
      soundEvent: { type: 'found', valueNorm: Math.min(1, k / Math.max(1, n)) },
    });

    stack.pop();
    return product;
  };

  const finalVal = recurse(n, 0);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'call-stack',
      frames: [
        {
          id: 'fact-result',
          call: 'factorial',
          args: `n=${n}`,
          returnValue: String(finalVal),
          state: 'found',
          depth: 0,
        },
      ],
      memoTable: { ...memo },
      outputSummary: `Complete: factorial(${n}) = ${finalVal}`,
    },
    highlights: {},
    activeLines: [9],
    explanation: `All call frames unwound cleanly! ${n}! = ${finalVal}.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth: 0 }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const factorialDefinition: AlgorithmDefinition<number, CallStackPayload> = {
  id: 'P37',
  slug: 'factorial',
  name: 'Recursive Factorial',
  category: 'math-backtracking',
  subcategory: 'Recursion, Backtracking & Number Theory',
  paradigm: 'Backtracking & Math',
  source: 'repo',
  repoPath: 'Problems/Factorial.js',
  stageType: 'call-stack',
  summary:
    'Pushes factorial(n) frames down to the base case 1 and unwinds multiplied return values.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: FACTORIAL_CODE,
  defaultInput: 6,
  presets: PRESETS,
  parseCustomInput: parseFactorialInput,
  createRandomInput: createRandomFactorialInput,
  generateSteps: generateFactorialSteps,
};
