import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  MatrixGridPayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const SIEVE_CODE = [
  'const sieveOfEratosthenes = (n) => {',
  '  const isPrime = Array(n + 1).fill(true);',
  '  isPrime[0] = isPrime[1] = false;',
  '  for (let p = 2; p * p <= n; p++) {',
  '    if (isPrime[p]) {',
  '      for (let m = p * p; m <= n; m += p) {',
  '        isPrime[m] = false;',
  '      }',
  '    }',
  '  }',
  '  return isPrime.map((ok, v) => (ok ? v : -1)).filter((v) => v > 1);',
  '};',
].join('\n');

const PRESETS: readonly InputPreset<number>[] = [
  {
    id: 'n-30',
    label: 'Classic N = 30 (10 Primes)',
    description: 'Shows primes 2, 3, 5 sweeping multiples up to √30 ≈ 5.47.',
    data: 30,
  },
  {
    id: 'n-50',
    label: 'Extended N = 50 (15 Primes)',
    description: 'Sweeps primes p = 2, 3, 5, 7 starting waves cleanly at p² (4, 9, 25, 49).',
    data: 50,
  },
  {
    id: 'n-20',
    label: 'Compact N = 20 (8 Primes)',
    description: 'Quick 4×5 matrix showing p=2 and p=3 composite waves.',
    data: 20,
  },
];

export function parseSieveInput(raw: string): number | null {
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < 5 || n > 60) {
    return null;
  }
  return n;
}

export function createRandomSieveInput(): number {
  const options = [18, 24, 30, 36, 42, 48];
  return options[Math.floor(Math.random() * options.length)]!;
}

export function generateSieveSteps(
  input: number
): readonly VisualizationStep<MatrixGridPayload>[] {
  const n = Math.max(5, Math.min(60, Math.floor(input)));
  const cols = n <= 20 ? 5 : n <= 30 ? 6 : 10;
  const rowsCount = Math.ceil(n / cols);
  const steps: VisualizationStep<MatrixGridPayload>[] = [];

  const isPrime = Array<boolean>(n + 1).fill(true);
  isPrime[0] = false;
  isPrime[1] = false;
  const lockedPrimes = new Set<number>();

  let comparisons = 0;
  let swaps = 0; // crossed-out composite markings
  let stepId = 0;

  const coordForNum = (val: number): string => {
    const idx = val - 1;
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    return `${r},${c}`;
  };

  const buildGrid = (
    activePrime: number | null,
    activeMultiple: number | null,
    waveStart: number | null
  ): MatrixGridPayload['tables'] => {
    const cells: (number | string)[][] = [];
    const cellStates: Record<string, SemanticVizState> = {};

    for (let r = 0; r < rowsCount; r++) {
      const row: (number | string)[] = [];
      for (let c = 0; c < cols; c++) {
        const val = r * cols + c + 1;
        if (val > n) {
          row.push('—');
          cellStates[`${r},${c}`] = 'eliminated';
          continue;
        }
        row.push(isPrime[val] || val === 1 ? val : `×${val}`);
        const key = `${r},${c}`;
        if (val === 1) {
          cellStates[key] = 'eliminated';
        } else if (val === activeMultiple) {
          cellStates[key] = val === waveStart ? 'pivot' : 'swap';
        } else if (val === activePrime) {
          cellStates[key] = 'found';
        } else if (!isPrime[val]) {
          cellStates[key] = 'eliminated';
        } else if (lockedPrimes.has(val)) {
          cellStates[key] = 'found';
        } else {
          cellStates[key] = 'default';
        }
      }
      cells.push(row);
    }

    return [
      {
        id: 'sieve-grid',
        label: `Sieve Matrix 1..${n}`,
        cells,
        cellStates,
      },
    ];
  };

  const getCurrentPrimes = () => {
    const list: number[] = [];
    for (let v = 2; v <= n; v++) if (isPrime[v]) list.push(v);
    return list;
  };

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildGrid(null, null, null),
      summary: {
        LimitN: n,
        SqrtBound: Math.floor(Math.sqrt(n)),
        Status: 'Initialized 2..N',
      },
    },
    highlights: {},
    activeLines: [2, 3],
    explanation: `Initialize 1..${n} grid: cross out 1, assume 2..${n} prime, and scan p up to ⌊√${n}⌋ = ${Math.floor(Math.sqrt(n))}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const limit = Math.floor(Math.sqrt(n));
  for (let p = 2; p <= limit; p++) {
    comparisons++;
    if (!isPrime[p]) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'matrix-grid',
          tables: buildGrid(null, p, null),
          summary: {
            Inspect: `p = ${p} (already composite)`,
            PrimesLocked: lockedPrimes.size,
            Eliminated: swaps,
          },
        },
        highlights: { [coordForNum(p)]: 'eliminated' },
        activeLines: [4, 5],
        explanation: `Skip p = ${p}: already crossed out by a smaller prime factor.`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      });
      continue;
    }

    lockedPrimes.add(p);
    const waveStart = p * p;

    steps.push({
      id: stepId++,
      payload: {
        kind: 'matrix-grid',
        tables: buildGrid(p, null, null),
        summary: {
          PrimeLocked: `p = ${p}`,
          WaveStart: `p² = ${waveStart}`,
          StepSize: `+${p}`,
        },
      },
      highlights: {},
      activeLines: [5, 6],
      explanation: `Lock prime p = ${p}! Earlier multiples (< ${waveStart}) were already sieved, so begin crossing out from p² = ${waveStart} in steps of ${p}.`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: { type: 'found', valueNorm: p / Math.max(2, limit) },
    });

    for (let m = waveStart; m <= n; m += p) {
      const alreadyMarked = !isPrime[m];
      isPrime[m] = false;
      if (!alreadyMarked) swaps++;
      comparisons++;

      steps.push({
        id: stepId++,
        payload: {
          kind: 'matrix-grid',
          tables: buildGrid(p, m, waveStart),
          summary: {
            ActivePrime: `p = ${p}`,
            StrikeMultiple: `${m} (${p}×${m / p})`,
            Eliminated: swaps,
          },
        },
        highlights: {},
        activeLines: [6, 7],
        explanation: alreadyMarked
          ? `Multiple ${m} = ${p}×${m / p} is already crossed out.`
          : `Strike composite ${m} = ${p} × ${m / p}${m === waveStart ? ' (wave start p²)' : ''}.`,
        metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: m / n },
      });
    }
  }

  for (let v = 2; v <= n; v++) {
    if (isPrime[v]) lockedPrimes.add(v);
  }
  const primes = getCurrentPrimes();

  steps.push({
    id: stepId++,
    payload: {
      kind: 'matrix-grid',
      tables: buildGrid(null, null, null),
      summary: {
        Status: 'Complete',
        PrimesCount: primes.length,
        Primes: primes.join(', '),
      },
    },
    highlights: {},
    activeLines: [11],
    explanation: `Complete! Sieved ${n} numbers and found ${primes.length} primes ≤ ${n}: [${primes.join(', ')}].`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const sieveOfEratosthenesDefinition: AlgorithmDefinition<number, MatrixGridPayload> = {
  id: 'P41',
  slug: 'sieve-of-eratosthenes',
  name: 'Sieve of Eratosthenes',
  category: 'math-backtracking',
  subcategory: 'Recursion, Backtracking & Number Theory',
  paradigm: 'Backtracking & Math',
  source: 'added',
  stageType: 'matrix-grid',
  summary: 'Locks prime p in a 2..N matrix and eliminates multiples p², p²+p… in rhythmic waves.',
  complexity: {
    timeBest: 'O(n log log n)',
    timeAverage: 'O(n log log n)',
    timeWorst: 'O(n log log n)',
    space: 'O(n)',
  },
  code: SIEVE_CODE,
  defaultInput: 30,
  presets: PRESETS,
  parseCustomInput: parseSieveInput,
  createRandomInput: createRandomSieveInput,
  generateSteps: generateSieveSteps,
};
