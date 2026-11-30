import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type PrimeTestMode = 'sqrt' | 'linear';

export interface IsPrimeInput {
  num: number;
  mode: PrimeTestMode;
}

const IS_PRIME_CODE = [
  '// Mode A: Repo Linear Trial Division O(n)',
  'const isPrime = (num) => {',
  '  if (num < 2) return false;',
  '  let divisor = 2;',
  '  while (num > divisor) {',
  '    if (num % divisor === 0) return false;',
  '    divisor++;',
  '  }',
  '  return true;',
  '};',
  '',
  '// Mode B: √n Optimization Bound O(√n)',
  'const isPrimeSqrt = (num) => {',
  '  if (num < 2) return false;',
  '  for (let d = 2; d * d <= num; d++) {',
  '    if (num % d === 0) return false;',
  '  }',
  '  return true;',
  '};',
].join('\n');

const DEFAULT_INPUT: IsPrimeInput = { num: 29, mode: 'sqrt' };

const PRESETS: readonly InputPreset<IsPrimeInput>[] = [
  {
    id: 'prime-29-sqrt',
    label: 'Prime 29 (√n Bound → 4 checks)',
    description: 'Stops once d² > 29 (d = 6), proving primality cleanly without checking 6..28.',
    data: { num: 29, mode: 'sqrt' },
  },
  {
    id: 'repo-4',
    label: 'Repo Sample (n = 4 → false)',
    description: 'Exact test case from Problems/isPrime.js halted immediately by divisor 2.',
    data: { num: 4, mode: 'linear' },
  },
  {
    id: 'prime-29-linear',
    label: 'Prime 29 (Repo Linear → 27 checks)',
    description: 'Runs full 2..28 sweep matching original isPrime.js to contrast against √n bound.',
    data: { num: 29, mode: 'linear' },
  },
  {
    id: 'composite-49',
    label: 'Square Composite (n = 49 → false at d=7)',
    description: 'Highlights why d * d <= num MUST be inclusive (fails on √49 = 7).',
    data: { num: 49, mode: 'sqrt' },
  },
];

export function parseIsPrimeInput(raw: string): IsPrimeInput | null {
  const [numPart, modePart] = raw.split('|').map((s) => s.trim());
  const num = Number(numPart);
  if (!Number.isInteger(num) || num < 0 || num > 400) {
    return null;
  }
  const mode: PrimeTestMode =
    modePart && modePart.toLowerCase().includes('lin') ? 'linear' : 'sqrt';
  return { num, mode };
}

export function createRandomIsPrimeInput(): IsPrimeInput {
  const pool = [17, 19, 21, 23, 25, 29, 31, 35, 37, 43, 49, 53];
  return {
    num: pool[Math.floor(Math.random() * pool.length)]!,
    mode: 'sqrt',
  };
}

export function generateIsPrimeSteps(
  input: IsPrimeInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const { num, mode } = input;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];
  const sqrtLimit = Math.floor(Math.sqrt(Math.max(0, num)));

  let comparisons = 0;
  let stepId = 0;

  if (num < 2) {
    return [
      {
        id: 0,
        payload: {
          kind: 'memory-cells',
          cells: [`num=${num}`, 'verdict=false'],
          annotations: { Verdict: 'NOT PRIME (< 2)' },
        },
        highlights: { 0: 'swap', 1: 'swap' },
        activeLines: [3, 14],
        explanation: `${num} < 2 is not prime by definition → returns false.`,
        metrics: createMetricSnapshot({ comparisons: 1, steps: 1 }),
        soundEvent: { type: 'complete', valueNorm: 0.3 },
      },
    ];
  }

  const maxDivisor = mode === 'sqrt' ? sqrtLimit : num - 1;
  const testedDivisors: string[] = [];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [`num=${num}`, 'd=2', `${num}%2=?`, `bound=${maxDivisor}`, 'prime=?'],
      secondaryCells: ['(no divisors tested yet)'],
      secondaryLabel:
        mode === 'sqrt'
          ? `√n Optimization Bound: test d = 2..⌊√${num}⌋ = ${sqrtLimit}`
          : `Linear Sweep Bound: test d = 2..${num - 1}`,
      annotations: {
        Mode: mode === 'sqrt' ? 'O(√n) Bound' : 'Repo O(n) Linear',
        FloorSqrt: sqrtLimit,
      },
    },
    highlights: { 0: 'active', 3: 'pivot' },
    activeLines: mode === 'sqrt' ? [13, 15] : [2, 4, 5],
    explanation: `Test primality of ${num} using ${
      mode === 'sqrt' ? `√n bound (d ≤ ${sqrtLimit})` : `repo linear sweep (d < ${num})`
    }.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  let factorFound: number | null = null;
  for (let d = 2; d <= maxDivisor; d++) {
    const rem = num % d;
    comparisons++;
    const divides = rem === 0;
    testedDivisors.push(`${d}(r=${rem})`);

    const highlights: Record<number, SemanticVizState> = {
      0: 'active',
      1: divides ? 'swap' : 'compare',
      2: divides ? 'swap' : 'active',
      3: 'pivot',
      4: divides ? 'swap' : 'default',
    };

    const pointers: PointerMarker[] = [
      { id: 'd', label: `d=${d}`, index: 1, tone: divides ? 'swap' : 'compare' },
      { id: 'rem', label: `rem=${rem}`, index: 2, tone: divides ? 'swap' : 'active' },
    ];

    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [
          `num=${num}`,
          `d=${d}`,
          `${num}%${d}=${rem}`,
          `bound=${maxDivisor}`,
          divides ? 'COMPOSITE' : 'testing',
        ],
        secondaryCells: testedDivisors.slice(-10),
        secondaryLabel: `Tested Divisors (${testedDivisors.length}) · Progress ${d - 1}/${Math.max(1, maxDivisor - 1)}`,
        annotations: {
          Divisor: d,
          Remainder: rem,
          ...(mode === 'sqrt' ? { 'd²': `${d * d} ≤ ${num}` } : {}),
        },
      },
      highlights,
      pointers,
      activeLines: mode === 'sqrt' ? (divides ? [15, 16] : [15]) : divides ? [5, 6] : [5, 7],
      explanation: divides
        ? `Witness found! ${num} % ${d} === 0 (${num} = ${d} × ${num / d}) → composite (returns false).`
        : `${num} % ${d} = ${rem} ≠ 0 → ${d} does not divide ${num}; advance to ${d + 1}.`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: {
        type: divides ? 'swap' : 'compare',
        valueNorm: Math.min(1, d / Math.max(2, maxDivisor)),
      },
    });

    if (divides) {
      factorFound = d;
      break;
    }
  }

  if (factorFound === null) {
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [`num=${num}`, `bound=${maxDivisor}`, 'PRIME (true)'],
        target: num,
        secondaryCells: testedDivisors.slice(-10),
        secondaryLabel: `All ${testedDivisors.length} divisor(s) yielded non-zero remainders`,
        annotations: {
          Verdict: `${num} IS PRIME`,
          Checks: comparisons,
        },
      },
      highlights: { 0: 'found', 1: 'sorted', 2: 'found' },
      activeLines: mode === 'sqrt' ? [18] : [9],
      explanation: `Complete! No divisor in 2..${maxDivisor} divides ${num} → ${num} is PRIME (checked in ${comparisons} division(s)).`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 1 },
    });
  } else {
    steps.push({
      id: stepId++,
      payload: {
        kind: 'memory-cells',
        cells: [
          `num=${num}`,
          `factor=${factorFound}`,
          `${num}=${factorFound}×${num / factorFound}`,
          'FALSE',
        ],
        secondaryCells: testedDivisors.slice(-10),
        secondaryLabel: `Composite Factorization Discovered`,
        annotations: {
          Verdict: `NOT PRIME`,
          FactorPair: `${factorFound} × ${num / factorFound}`,
        },
      },
      highlights: { 0: 'default', 1: 'swap', 2: 'swap', 3: 'swap' },
      activeLines: mode === 'sqrt' ? [16] : [6],
      explanation: `Complete! Terminated early with divisor witness ${factorFound} (${num} = ${factorFound} × ${num / factorFound}) → returns false.`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: 0.4 },
    });
  }

  return steps;
}

export const isPrimeDefinition: AlgorithmDefinition<IsPrimeInput, MemoryCellPayload> = {
  id: 'P40',
  slug: 'is-prime',
  name: 'Primality Test (isPrime)',
  category: 'math-backtracking',
  subcategory: 'Recursion, Backtracking & Number Theory',
  paradigm: 'Backtracking & Math',
  source: 'repo',
  repoPath: 'Problems/isPrime.js',
  stageType: 'memory-cells',
  summary:
    'Tests trial divisors with live modulo remainder gauge (plus √n bound optimization toggle).',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(√n)',
    timeWorst: 'O(n)',
    space: 'O(1)',
  },
  code: IS_PRIME_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: PRESETS,
  parseCustomInput: parseIsPrimeInput,
  createRandomInput: createRandomIsPrimeInput,
  interactiveOps: [
    {
      id: 'mode-sqrt',
      label: 'Mode: √n Bound O(√n)',
      variant: 'primary',
      apply: (current) => ({ ...current, mode: 'sqrt' }),
    },
    {
      id: 'mode-linear',
      label: 'Mode: Linear Sweep (Repo)',
      variant: 'outline',
      apply: (current) => ({ ...current, mode: 'linear' }),
    },
  ],
  generateSteps: generateIsPrimeSteps,
};
