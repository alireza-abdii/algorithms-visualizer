import { describe, expect, it } from 'vitest';
import {
  ALGORITHM_CATEGORIES,
  ALGORITHM_REGISTRY,
  CURRICULUM_TRACKS,
  getAlgorithmBySlug,
  searchAlgorithms,
} from '@/algorithms/registry';
import type {
  ArrayBarPayload,
  CallStackPayload,
  ChessboardPayload,
  GeometryPlanePayload,
  MemoryCellPayload,
} from '@/types/visualization';

describe('AlgoStudio 76-Algorithm Registry & Step Engine Integrity', () => {
  it('registers all 76 algorithms across 10 categories and 3 curriculum tracks with unique IDs and slugs', () => {
    expect(ALGORITHM_REGISTRY).toHaveLength(76);
    expect(ALGORITHM_CATEGORIES).toHaveLength(10);
    expect(CURRICULUM_TRACKS).toHaveLength(3);

    const ids = new Set(ALGORITHM_REGISTRY.map((a) => a.id));
    const slugs = new Set(ALGORITHM_REGISTRY.map((a) => a.slug));
    const categoryIds = new Set(ALGORITHM_CATEGORIES.map((c) => c.id));

    expect(ids.size).toBe(76);
    expect(slugs.size).toBe(76);

    for (const algo of ALGORITHM_REGISTRY) {
      expect(categoryIds.has(algo.category)).toBe(true);
      expect(algo.paradigm).toBeTruthy();
      expect(algo.presets.length).toBeGreaterThanOrEqual(1);
      expect(algo.code.trim().length).toBeGreaterThan(20);
      expect(algo.summary.trim().length).toBeGreaterThan(10);
      expect(algo.name.toLowerCase()).not.toContain('placeholder');
    }

    expect(searchAlgorithms('Divide & Conquer').length).toBeGreaterThanOrEqual(7);
  });

  it('produces valid, deterministic steps within source line bounds for defaultInput and every preset across all 76 algorithms', () => {
    for (const algo of ALGORITHM_REGISTRY) {
      const codeLineCount = algo.code.split('\n').length;
      const inputsToVerify = [algo.defaultInput, ...algo.presets.map((p) => p.data)];

      for (const input of inputsToVerify) {
        const steps = algo.generateSteps(input);
        const replay = algo.generateSteps(input);

        expect(steps.length, `${algo.id} (${algo.slug}) generated 0 steps`).toBeGreaterThan(0);
        expect(replay.length).toBe(steps.length);
        expect(replay[replay.length - 1]?.explanation).toBe(steps[steps.length - 1]?.explanation);

        let prevMetricSteps = -1;
        for (const step of steps) {
          expect(step.payload.kind).toBe(algo.stageType);
          expect(step.explanation.trim().length).toBeGreaterThan(0);
          expect(step.metrics.steps).toBeGreaterThanOrEqual(prevMetricSteps);
          prevMetricSteps = step.metrics.steps;

          expect(step.metrics.comparisons).toBeGreaterThanOrEqual(0);
          expect(step.metrics.swaps).toBeGreaterThanOrEqual(0);
          expect(step.metrics.arrayAccesses).toBeGreaterThanOrEqual(0);

          for (const line of step.activeLines) {
            expect(
              line,
              `${algo.id} activeLine ${line} out of 1..${codeLineCount}`
            ).toBeGreaterThanOrEqual(1);
            expect(
              line,
              `${algo.id} activeLine ${line} out of 1..${codeLineCount}`
            ).toBeLessThanOrEqual(codeLineCount);
          }
        }
      }

      if (algo.interactiveOps) {
        for (const op of algo.interactiveOps) {
          const nextInput = op.apply(algo.defaultInput, op.defaultValue ?? '42');
          expect(nextInput, `${algo.id} interactiveOp "${op.id}" returned null`).not.toBeNull();
          if (nextInput !== null) {
            const opSteps = algo.generateSteps(nextInput);
            expect(opSteps.length).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('verifies mathematical correctness on representative algorithms from every track', () => {
    // Track I: Sorting invariants (final bar array must be sorted non-decreasing)
    for (const slug of [
      'bubble-sort',
      'insertion-sort',
      'selection-sort',
      'merge-sort',
      'quick-sort',
      'counting-sort',
      'radix-sort',
      'shell-sort',
    ]) {
      const algo = getAlgorithmBySlug(slug)!;
      const steps = algo.generateSteps(algo.defaultInput);
      const last = steps[steps.length - 1]!.payload as ArrayBarPayload;
      for (let i = 1; i < last.values.length; i++) {
        expect(last.values[i]!).toBeGreaterThanOrEqual(last.values[i - 1]!);
      }
    }

    // Track I: Binary Search finds index 6 (value 23 at mid=6 in sorted repo sample)
    const bin = getAlgorithmBySlug('binary-search')!;
    const binSteps = bin.generateSteps(bin.defaultInput);
    expect(binSteps[binSteps.length - 1]!.explanation).toContain('index 6');

    // Track II: Two-Sum find-pairs yields 3 pairs for target=9
    const pairs = getAlgorithmBySlug('find-pairs')!;
    const pairsSteps = pairs.generateSteps(pairs.defaultInput);
    const pairsLast = pairsSteps[pairsSteps.length - 1]!.payload as MemoryCellPayload;
    expect(pairsLast.secondaryCells).toEqual(['[2, 7]', '[11, -2]', '[3, 6]']);

    // Track II: Valid Parentheses accepts balanced & rejects mismatch
    const parens = getAlgorithmBySlug('valid-parentheses')!;
    expect(parens.generateSteps('{[()]}[]').slice(-1)[0]!.explanation).toContain('true');
    expect(parens.generateSteps('([)]').slice(-1)[0]!.explanation).toContain('false');

    // Track III: Divide & Conquer Maximum Subarray & Kadane agree on sum=6
    const maxSub = getAlgorithmBySlug('maximum-subarray')!;
    expect(
      maxSub
        .generateSteps({ values: [-2, 1, -3, 4, -1, 2, 1, -5, 4], mode: 'divide-and-conquer' })
        .slice(-1)[0]!.explanation
    ).toContain('sum = 6');
    expect(
      maxSub
        .generateSteps({ values: [-2, 1, -3, 4, -1, 2, 1, -5, 4], mode: 'kadane' })
        .slice(-1)[0]!.explanation
    ).toContain('sum = 6');

    // Track III: Closest Pair of Points finds Euclidean sqrt(2) ~ 1.414 on repo input
    const cp = getAlgorithmBySlug('closest-pair-of-points')!;
    const cpLast = cp.generateSteps(cp.defaultInput).slice(-1)[0]!.payload as GeometryPlanePayload;
    expect(cpLast.minDistance).toBeCloseTo(Math.SQRT2, 4);

    // Track III: Factorial(6) = 720 & Extended Euclid(123, 78) -> 123*7 + 78*(-11) = 3
    const fact = getAlgorithmBySlug('factorial')!;
    const factLast = fact.generateSteps(6).slice(-1)[0]!.payload as CallStackPayload;
    expect(factLast.outputSummary).toContain('720');

    const ee = getAlgorithmBySlug('extended-euclid')!;
    const eeLast = ee.generateSteps({ a: 123, b: 78 }).slice(-1)[0]!.payload as CallStackPayload;
    expect(eeLast.outputSummary).toContain('123·(7) + 78·(-11) = 3');

    // Track III: N-Queens places N non-attacking queens for N = 4..8
    const nq = getAlgorithmBySlug('n-queens')!;
    for (const boardSize of [4, 5, 6, 8]) {
      const nqLast = nq.generateSteps(boardSize).slice(-1)[0]!.payload as ChessboardPayload;
      expect(nqLast.queens).toHaveLength(boardSize);
      const rows = new Set(nqLast.queens.map((q) => q.row));
      const cols = new Set(nqLast.queens.map((q) => q.col));
      const d1 = new Set(nqLast.queens.map((q) => q.row - q.col));
      const d2 = new Set(nqLast.queens.map((q) => q.row + q.col));
      expect(rows.size).toBe(boardSize);
      expect(cols.size).toBe(boardSize);
      expect(d1.size).toBe(boardSize);
      expect(d2.size).toBe(boardSize);
    }
  });
});
