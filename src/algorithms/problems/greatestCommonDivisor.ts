import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type GcdMode = 'trial' | 'euclidean';

export interface GcdInput {
  n1: number;
  n2: number;
  mode: GcdMode;
}

const GCD_CODE = [
  '// Mode A: Repo Trial Divisor Sweep O(min(n1, n2))',
  'const greatestCommonDivisor = (n1, n2) => {',
  '  let divisor = 2, greatestDivisor = 1;',
  '  if (n1 < 2 || n2 < 2) return 1;',
  '  while (n1 >= divisor && n2 >= divisor) {',
  '    if (n1 % divisor === 0 && n2 % divisor === 0) greatestDivisor = divisor;',
  '    divisor++;',
  '  }',
  '  return greatestDivisor;',
  '};',
  '',
  '// Mode B: Euclidean Modulo O(log min(a, b))',
  'const gcdEuclidean = (a, b) => {',
  '  while (b !== 0) { const rem = a % b; a = b; b = rem; }',
  '  return a;',
  '};',
].join('\n');

const DEFAULT_INPUT: GcdInput = {
  n1: 14,
  n2: 21,
  mode: 'trial',
};

const PRESETS: readonly InputPreset<GcdInput>[] = [
  {
    id: 'repo-14-21-trial',
    label: 'Repo Sample 1 (14, 21 → 7) [Trial Sweep]',
    description: 'First test case from Greatest-Common-Divisor.js sweeping divisors 2..14.',
    data: { n1: 14, n2: 21, mode: 'trial' },
  },
  {
    id: 'repo-69-169-euclid',
    label: 'Repo Sample 2 (69, 169 → 1) [Euclidean]',
    description: 'Second test case solved via Euclidean remainders in 5 steps instead of 68!',
    data: { n1: 69, n2: 169, mode: 'euclidean' },
  },
  {
    id: 'repo-69-169-trial',
    label: 'Repo Sample 2 (69, 169 → 1) [Trial Sweep]',
    description: 'Shows O(min) trial division scanning all 68 candidates on coprime integers.',
    data: { n1: 69, n2: 169, mode: 'trial' },
  },
  {
    id: 'classic-48-18',
    label: 'Multi-Factor Pair (48, 18 → 6) [Trial]',
    description: 'Records common divisors 2, 3, and finally 6 across trial sweep.',
    data: { n1: 48, n2: 18, mode: 'trial' },
  },
];

export function parseGcdInput(raw: string): GcdInput | null {
  const [numsPart, modePart] = raw.split('|').map((s) => s.trim());
  const nums = (numsPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (nums.length !== 2 || nums.some((v) => !Number.isInteger(v) || v < 1 || v > 500)) {
    return null;
  }

  const mode: GcdMode = modePart && modePart.toLowerCase().includes('euc') ? 'euclidean' : 'trial';

  return { n1: nums[0]!, n2: nums[1]!, mode };
}

export function createRandomGcdInput(): GcdInput {
  const factor = Math.floor(Math.random() * 6) + 2;
  const n1 = factor * (Math.floor(Math.random() * 8) + 2);
  const n2 = factor * (Math.floor(Math.random() * 9) + 2);
  return { n1, n2, mode: 'trial' };
}

export function generateGcdSteps(input: GcdInput): readonly VisualizationStep<MemoryCellPayload>[] {
  const { n1, n2, mode } = input;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  let comparisons = 0;
  let swaps = 0; // gcd record updates or Euclidean steps
  let stepId = 0;

  if (mode === 'euclidean') {
    let a = n1;
    let b = n2;
    const chain: string[] = [`gcd(${a}, ${b})`];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [`a=${a}`, `b=${b}`, `q=?`, `a%b=?`],
        secondaryCells: [...chain],
        secondaryLabel: 'Euclidean Remainder Chain',
        annotations: {
          Mode: 'Euclidean O(log min)',
          Pair: `(${n1}, ${n2})`,
        },
      },
      highlights: { 0: 'active', 1: 'pivot' },
      pointers: [
        { id: 'a', label: 'a', index: 0, tone: 'active' },
        { id: 'b', label: 'b', index: 1, tone: 'pivot' },
      ],
      activeLines: [13],
      explanation: `Start Euclidean GCD on (${a}, ${b}) — repeatedly replace (a, b) with (b, a % b).`,
      metrics: createMetricSnapshot({ steps: stepId }),
    });

    while (b !== 0) {
      comparisons++;
      const q = Math.floor(a / b);
      const rem = a % b;
      swaps++;
      chain.push(`→ (${b}, ${rem})`);

      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [`a=${a}`, `b=${b}`, `q=${q}`, `${a}%${b}=${rem}`],
          secondaryCells: chain.slice(-6),
          secondaryLabel: 'Euclidean Remainder Reductions',
          annotations: {
            Identity: `${a} = ${q}·${b} + ${rem}`,
            NextPair: `(${b}, ${rem})`,
          },
        },
        highlights: { 0: 'active', 1: 'pivot', 2: 'default', 3: rem === 0 ? 'found' : 'compare' },
        pointers: [
          { id: 'r', label: `rem=${rem}`, index: 3, tone: rem === 0 ? 'found' : 'compare' },
        ],
        activeLines: [14],
        explanation: `${a} = ${q} × ${b} + ${rem} → next step computes gcd(${b}, ${rem}).`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        soundEvent: {
          type: rem === 0 ? 'found' : 'compare',
          valueNorm: Math.max(0.15, 1 - rem / Math.max(1, b)),
        },
      });

      a = b;
      b = rem;
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [`a=${a}`, 'b=0', `gcd=${a}`],
        target: a,
        secondaryCells: chain,
        secondaryLabel: `Euclidean Path (${swaps} divisions)`,
        annotations: {
          Status: 'Complete',
          GCD: a,
        },
      },
      highlights: { 0: 'found', 1: 'eliminated', 2: 'found' },
      activeLines: [15],
      explanation: `Complete in ${swaps} division step(s)! b === 0 → gcd(${n1}, ${n2}) = ${a}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });

    return steps;
  }

  // Trial Divisor mode matching Problems/Greatest-Common-Divisor.js
  if (n1 < 2 || n2 < 2) {
    return [
      {
        id: 0,
        payload: {
          kind: 'memory-cells',
          cells: [`n1=${n1}`, `n2=${n2}`, 'gcd=1'],
          target: 1,
          annotations: { GCD: 1 },
        },
        highlights: { 2: 'found' },
        activeLines: [4],
        explanation: `Either ${n1} < 2 or ${n2} < 2 → immediately returns 1.`,
        metrics: createMetricSnapshot({ steps: 1 }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      },
    ];
  }

  let divisor = 2;
  let greatestDivisor = 1;
  const limit = Math.min(n1, n2);
  const foundDivisors: number[] = [1];

  const makeDivisorCells = (d: number | null): string[] => {
    if (limit <= 18) {
      return Array.from({ length: limit }, (_, idx) => {
        const val = idx + 1;
        if (val === greatestDivisor) return `★ ${val}`;
        if (d !== null && val === d) return `▶ ${val}`;
        return String(val);
      });
    }
    return foundDivisors.map((v) => `div:${v}`);
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [`n1=${n1}`, `n2=${n2}`, 'd=2', `${n1}%2=?`, `${n2}%2=?`, 'best=1'],
      secondaryCells: makeDivisorCells(null),
      secondaryLabel: limit <= 18 ? `Candidate Divisors 1..${limit}` : 'Common Divisors Discovered',
      annotations: {
        Divisor: 2,
        BestGCD: 1,
      },
    },
    highlights: { 0: 'active', 1: 'active', 5: 'sorted' },
    activeLines: [3],
    explanation: `Initialize divisor = 2 and greatestDivisor = 1 for (${n1}, ${n2}). Sweep d up to min(${n1}, ${n2}) = ${limit}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (n1 >= divisor && n2 >= divisor) {
    const rem1 = n1 % divisor;
    const rem2 = n2 % divisor;
    comparisons += 2;
    const bothDivide = rem1 === 0 && rem2 === 0;

    if (bothDivide) {
      greatestDivisor = divisor;
      foundDivisors.push(divisor);
      swaps++;
    }

    const highlights: Record<number, SemanticVizState> = {
      0: 'default',
      1: 'default',
      2: bothDivide ? 'found' : 'active',
      3: rem1 === 0 ? 'found' : 'compare',
      4: rem2 === 0 ? 'found' : 'compare',
      5: bothDivide ? 'found' : 'sorted',
    };

    const pointers: PointerMarker[] = [
      { id: 'd', label: `d=${divisor}`, index: 2, tone: bothDivide ? 'found' : 'active' },
      { id: 'best', label: `best=${greatestDivisor}`, index: 5, tone: 'found' },
    ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [
          `n1=${n1}`,
          `n2=${n2}`,
          `d=${divisor}`,
          `${n1}%${divisor}=${rem1}`,
          `${n2}%${divisor}=${rem2}`,
          `best=${greatestDivisor}`,
        ],
        secondaryCells: makeDivisorCells(divisor),
        secondaryLabel:
          limit <= 18
            ? `Divisor Ruler 1..${limit} (★ = current best ${greatestDivisor})`
            : `Common Divisors Found: [${foundDivisors.join(', ')}]`,
        annotations: {
          Candidate: `${divisor} / ${limit}`,
          DividesBoth: bothDivide ? 'YES' : 'NO',
          GreatestDivisor: greatestDivisor,
        },
      },
      highlights,
      pointers,
      activeLines: bothDivide ? [5, 6] : [5, 7],
      explanation: bothDivide
        ? `d = ${divisor} divides both ${n1} and ${n2} (remainders 0, 0) → update greatestDivisor = ${divisor}!`
        : `d = ${divisor}: remainders (${rem1}, ${rem2}) ≠ (0, 0) → advance d to ${divisor + 1}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: {
        type: bothDivide ? 'found' : 'compare',
        valueNorm: divisor / Math.max(1, limit),
      },
    });

    divisor++;
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [`n1=${n1}`, `n2=${n2}`, `gcd=${greatestDivisor}`],
      target: greatestDivisor,
      secondaryCells: foundDivisors.map((v) => `div=${v}`),
      secondaryLabel: `All Common Divisors: [${foundDivisors.join(', ')}]`,
      annotations: {
        Status: 'Complete',
        GCD: greatestDivisor,
        Trials: limit - 1,
      },
    },
    highlights: { 0: 'sorted', 1: 'sorted', 2: 'found' },
    activeLines: [9],
    explanation: `Complete! Swept ${limit - 1} candidate divisors → greatestCommonDivisor(${n1}, ${n2}) = ${greatestDivisor}.`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const greatestCommonDivisorDefinition: AlgorithmDefinition<GcdInput, MemoryCellPayload> = {
  id: 'P38',
  slug: 'greatest-common-divisor',
  name: 'Greatest Common Divisor (GCD)',
  category: 'math-backtracking',
  subcategory: 'Recursion, Backtracking & Number Theory',
  paradigm: 'Backtracking & Math',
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
  code: GCD_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: PRESETS,
  parseCustomInput: parseGcdInput,
  createRandomInput: createRandomGcdInput,
  interactiveOps: [
    {
      id: 'mode-trial',
      label: 'Mode: Trial Divisor (Repo)',
      variant: 'primary',
      apply: (current) => ({ ...current, mode: 'trial' }),
    },
    {
      id: 'mode-euclidean',
      label: 'Mode: Euclidean Modulo',
      variant: 'outline',
      apply: (current) => ({ ...current, mode: 'euclidean' }),
    },
  ],
  generateSteps: generateGcdSteps,
};
