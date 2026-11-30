import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  CallStackFrame,
  CallStackPayload,
  InputPreset,
  VisualizationStep,
} from '@/types/visualization';

export interface ExtendedEuclidInput {
  a: number;
  b: number;
}

const EXTENDED_EUCLID_CODE = [
  'const extendedEuclid = (a, b) => {',
  '  if (b === 0) {',
  '    return { gcd: a, x: 1, y: 0 };',
  '  }',
  '  const result = extendedEuclid(b, a % b);',
  '  const x = result.y;',
  '  const y = result.x - Math.floor(a / b) * result.y;',
  '  return { gcd: result.gcd, x, y };',
  '};',
  '',
  'extendedEuclid(123, 78); // { gcd: 3, x: 7, y: -11 }',
].join('\n');

const DEFAULT_INPUT: ExtendedEuclidInput = { a: 123, b: 78 };

const PRESETS: readonly InputPreset<ExtendedEuclidInput>[] = [
  {
    id: 'repo-123-78',
    label: 'Repo Sample (123, 78 → gcd=3, x=7, y=-11)',
    description: 'Exact inputs from Problems/Extended-Euclid.js verifying 123(7) + 78(-11) = 3.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'mod-inv-17-43',
    label: 'Coprime Inverse (17, 43 → gcd=1, x=-5, y=2)',
    description: 'Finds modular inverse 17⁻¹ ≡ -5 ≡ 38 (mod 43) via Bézout coefficients.',
    data: { a: 17, b: 43 },
  },
  {
    id: 'multiples-35-15',
    label: 'Non-Coprime (35, 15 → gcd=5, x=1, y=-2)',
    description: 'Compact 4-frame recursion demonstrating 35(1) + 15(-2) = 5.',
    data: { a: 35, b: 15 },
  },
];

export function parseExtendedEuclidInput(raw: string): ExtendedEuclidInput | null {
  const nums = raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (nums.length !== 2 || nums.some((v) => !Number.isInteger(v) || v < 0 || v > 10000)) {
    return null;
  }
  if (nums[0] === 0 && nums[1] === 0) {
    return null;
  }
  return { a: nums[0]!, b: nums[1]! };
}

export function createRandomExtendedEuclidInput(): ExtendedEuclidInput {
  const a = Math.floor(Math.random() * 140) + 25;
  const b = Math.floor(Math.random() * 90) + 15;
  return { a, b };
}

interface EuclidResult {
  gcd: number;
  x: number;
  y: number;
}

export function generateExtendedEuclidSteps(
  input: ExtendedEuclidInput
): readonly VisualizationStep<CallStackPayload>[] {
  const { a: rootA, b: rootB } = input;
  const steps: VisualizationStep<CallStackPayload>[] = [];
  const stack: CallStackFrame[] = [];
  const bezoutLog: Record<string, string> = {};

  let comparisons = 0;
  let stepId = 0;

  const cloneFrames = (): CallStackFrame[] => stack.map((f) => ({ ...f }));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'call-stack',
      frames: [],
      outputSummary: `Solve ax + by = gcd(${rootA}, ${rootB}) using Extended Euclid`,
    },
    highlights: {},
    activeLines: [1, 11],
    explanation: `Invoke extendedEuclid(${rootA}, ${rootB}): descend via (b, a % b) until b === 0, then back-substitute (x, y).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const solve = (a: number, b: number, depth: number): EuclidResult => {
    const q = b === 0 ? 0 : Math.floor(a / b);
    const rem = b === 0 ? 0 : a % b;

    const frame: CallStackFrame = {
      id: `ee-${depth}-${a}-${b}`,
      call: 'extendedEuclid',
      args: b === 0 ? `${a}, 0` : `${a}, ${b} · q=${q}, r=${rem}`,
      state: 'active',
      depth,
    };

    stack.forEach((f) => {
      f.state = 'default';
    });
    stack.push(frame);
    comparisons++;

    if (b === 0) {
      frame.state = 'found';
      frame.returnValue = `gcd=${a}, x=1, y=0`;
      bezoutLog[`d${depth}(${a},0)`] = `${a}·1 + 0·0 = ${a}`;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'call-stack',
          frames: cloneFrames(),
          memoTable: { ...bezoutLog },
          outputSummary: `Base case b === 0: gcd = ${a}, x = 1, y = 0 (${a}·1 + 0·0 = ${a})`,
        },
        highlights: {},
        activeLines: [2, 3],
        explanation: `Base case (a=${a}, b=0): return { gcd: ${a}, x: 1, y: 0 }. Begin bottom-up Bézout substitution.`,
        metrics: createMetricSnapshot({
          comparisons,
          steps: stepId,
          recursionDepth: stack.length,
        }),
        soundEvent: { type: 'found', valueNorm: 0.5 },
      });

      stack.pop();
      return { gcd: a, x: 1, y: 0 };
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'call-stack',
        frames: cloneFrames(),
        ...(Object.keys(bezoutLog).length > 0 ? { memoTable: { ...bezoutLog } } : {}),
        outputSummary: `${a} = ${q}·${b} + ${rem} → recurse extendedEuclid(${b}, ${rem})`,
      },
      highlights: {},
      activeLines: [5],
      explanation: `Divide ${a} by ${b}: ⌊${a}/${b}⌋ = ${q}, remainder = ${rem}. Recurse with (${b}, ${rem}).`,
      metrics: createMetricSnapshot({
        comparisons,
        steps: stepId,
        recursionDepth: stack.length,
      }),
      soundEvent: { type: 'compare', valueNorm: Math.min(1, (depth + 1) / 8) },
    });

    const child = solve(b, rem, depth + 1);
    const x = child.y;
    const y = child.x - q * child.y;

    frame.state = 'found';
    frame.returnValue = `gcd=${child.gcd}, x=${x}, y=${y}`;
    bezoutLog[`d${depth}(${a},${b})`] = `${a}(${x}) + ${b}(${y}) = ${a * x + b * y}`;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'call-stack',
        frames: cloneFrames(),
        memoTable: { ...bezoutLog },
        outputSummary: `Unwind (${a}, ${b}): x = y₁ = ${x}, y = x₁ - ${q}·y₁ = ${child.x} - ${q}·(${child.y}) = ${y}`,
      },
      highlights: {},
      activeLines: [6, 7, 8],
      explanation: `Back-substitute for (${a}, ${b}): x = ${x}, y = ${child.x} - ${q}·(${child.y}) = ${y}. Check: ${a}(${x}) + ${b}(${y}) = ${a * x + b * y}.`,
      metrics: createMetricSnapshot({
        comparisons,
        steps: stepId,
        recursionDepth: stack.length,
      }),
      soundEvent: { type: 'found', valueNorm: Math.min(1, 0.55 + (1 / (depth + 2)) * 0.4) },
    });

    stack.pop();
    return { gcd: child.gcd, x, y };
  };

  const res = solve(rootA, rootB, 0);
  const check = rootA * res.x + rootB * res.y;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'call-stack',
      frames: [
        {
          id: 'ee-final',
          call: 'extendedEuclid',
          args: `${rootA}, ${rootB}`,
          returnValue: `gcd=${res.gcd}, x=${res.x}, y=${res.y}`,
          state: 'found',
          depth: 0,
        },
      ],
      memoTable: { ...bezoutLog },
      outputSummary: `Complete! ${rootA}·(${res.x}) + ${rootB}·(${res.y}) = ${check} = gcd(${rootA}, ${rootB})`,
    },
    highlights: {},
    activeLines: [8, 11],
    explanation: `Complete! gcd(${rootA}, ${rootB}) = ${res.gcd} with Bézout coefficients x = ${res.x}, y = ${res.y} (${rootA}·${res.x} + ${rootB}·${res.y} = ${check}).`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth: 0 }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const extendedEuclidDefinition: AlgorithmDefinition<ExtendedEuclidInput, CallStackPayload> =
  {
    id: 'P39',
    slug: 'extended-euclid',
    name: 'Extended Euclidean Algorithm',
    category: 'math-backtracking',
    subcategory: 'Recursion, Backtracking & Number Theory',
    paradigm: 'Backtracking & Math',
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
    code: EXTENDED_EUCLID_CODE,
    defaultInput: DEFAULT_INPUT,
    presets: PRESETS,
    parseCustomInput: parseExtendedEuclidInput,
    createRandomInput: createRandomExtendedEuclidInput,
    generateSteps: generateExtendedEuclidSteps,
  };
