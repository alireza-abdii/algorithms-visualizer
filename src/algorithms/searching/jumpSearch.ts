import { createMetricSnapshot } from '@/algorithms/registry';
import { parseSortedArraySearchInput } from '@/algorithms/searching/binarySearch';
import type { ArraySearchInput } from '@/algorithms/searching/linearSearch';
import type {
  AlgorithmDefinition,
  MemoryCellPayload,
  PointerMarker,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const JUMP_SEARCH_CODE = [
  'const jumpSearch = (arr, target) => {',
  '  const n = arr.length;',
  '  const blockSize = Math.floor(Math.sqrt(n));',
  '  let step = blockSize;',
  '  let prev = 0;',
  '',
  '  while (arr[Math.min(step, n) - 1] < target) {',
  '    prev = step;',
  '    step += blockSize;',
  '    if (prev >= n) return -1;',
  '  }',
  '',
  '  while (arr[prev] < target) {',
  '    prev++;',
  '    if (prev === Math.min(step, n)) return -1;',
  '  }',
  '',
  '  if (arr[prev] === target) return prev;',
  '  return -1;',
  '};',
].join('\n');

const DEFAULT_INPUT: ArraySearchInput = {
  values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19],
  target: 13,
};

function buildJumpHighlights(
  length: number,
  eliminatedBefore: number,
  blockEnd: number,
  overrides: Record<number, SemanticVizState> = {}
): Record<number, SemanticVizState> {
  const highlights: Record<number, SemanticVizState> = {};
  for (let idx = 0; idx < length; idx++) {
    if (idx < eliminatedBefore || idx > blockEnd) {
      highlights[idx] = 'eliminated';
    }
  }
  for (const [key, state] of Object.entries(overrides)) {
    highlights[Number(key)] = state;
  }
  return highlights;
}

export function generateJumpSearchSteps(
  input: ArraySearchInput
): readonly VisualizationStep<MemoryCellPayload>[] {
  const wasSorted = input.values.every((val, idx, arr) => idx === 0 || (arr[idx - 1] ?? val) <= val);
  const values = wasSorted ? [...input.values] : [...input.values].sort((a, b) => a - b);
  const target = input.target;
  const n = values.length;
  const steps: VisualizationStep<MemoryCellPayload>[] = [];

  if (n === 0) {
    return [
      {
        id: 0,
        payload: {
          kind: 'memory-cells',
          cells: [],
          target,
          annotations: { result: -1 },
        },
        highlights: {},
        activeLines: [19],
        explanation: `Array is empty; target ${target} cannot be found (return -1).`,
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const blockSize = Math.max(1, Math.floor(Math.sqrt(n)));
  let step = blockSize;
  let prev = 0;
  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;
  const jumpTrail: string[] = [];

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      windowRange: [0, Math.min(step, n) - 1],
      annotations: {
        blockSize: `√${n}→${blockSize}`,
        prev,
        step,
        phase: 'jump-init',
      },
    },
    highlights: buildJumpHighlights(n, 0, Math.min(step, n) - 1),
    pointers: [
      { id: 'prev', label: 'prev', index: 0, tone: 'active' },
      { id: 'probe', label: 'blockEnd', index: Math.min(step, n) - 1, tone: 'pivot' },
    ],
    activeLines: [2, 3, 4, 5],
    explanation: wasSorted
      ? `Set block jump size √${n} ≈ ${blockSize}, prev = 0, step = ${step} for target = ${target}.`
      : `Sorted input ascending, then set block jump size √${n} ≈ ${blockSize} for target = ${target}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  // Phase 1: Fixed-stride block jumps
  while (prev < n) {
    const blockEnd = Math.min(step, n) - 1;
    const probeVal = values[blockEnd];
    if (probeVal === undefined) {
      break;
    }

    comparisons++;
    arrayAccesses++;
    jumpTrail.push(`[${blockEnd}]=${probeVal}`);
    const norm = n > 1 ? blockEnd / (n - 1) : 0.5;

    if (probeVal < target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, blockEnd],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: {
            prev,
            probe: blockEnd,
            blockSize,
            phase: 'block-jump',
          },
        },
        highlights: buildJumpHighlights(n, prev, blockEnd, { [blockEnd]: 'compare' }),
        pointers: [
          { id: 'prev', label: 'prev', index: prev, tone: 'active' },
          { id: 'probe', label: `jump@${blockEnd}`, index: blockEnd, tone: 'compare' },
        ],
        activeLines: [7],
        explanation: `Check block tail arr[${blockEnd}] (${probeVal}) < target (${target}) — jump forward by ${blockSize}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });

      prev = step;
      step += blockSize;

      if (prev >= n) {
        steps.push({
          id: stepId++,
          payload: {
            kind: 'memory-cells',
            cells: [...values],
            target,
            secondaryCells: [...jumpTrail],
            secondaryLabel: 'Block Tail Jumps (√n stride)',
            annotations: { prev, step, result: -1 },
          },
          highlights: buildJumpHighlights(n, n, -1),
          activeLines: [8, 9, 10],
          explanation: `Next block start prev = ${prev} >= n (${n}); target ${target} exceeds all elements — return -1.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.2 },
        });
        return steps;
      }

      const nextEnd = Math.min(step, n) - 1;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, nextEnd],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: {
            prev,
            step: Math.min(step, n),
            blockSize,
            phase: 'advance-block',
          },
        },
        highlights: buildJumpHighlights(n, prev, nextEnd),
        pointers: [
          { id: 'prev', label: 'prev', index: prev, tone: 'active' },
          { id: 'probe', label: 'blockEnd', index: nextEnd, tone: 'pivot' },
        ],
        activeLines: [8, 9],
        explanation: `Leap to next block [${prev}..${nextEnd}] (discarding earlier elements < ${target}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    } else {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, blockEnd],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: {
            prev,
            blockEnd,
            phase: 'block-bracketed',
          },
        },
        highlights: buildJumpHighlights(n, prev, blockEnd, { [blockEnd]: 'pivot' }),
        pointers: [
          { id: 'prev', label: 'prev', index: prev, tone: 'active' },
          { id: 'probe', label: `stop@${blockEnd}`, index: blockEnd, tone: 'pivot' },
        ],
        activeLines: [7],
        explanation: `arr[${blockEnd}] (${probeVal}) >= target (${target}) — target must lie inside block [${prev}..${blockEnd}]. Switch to linear walk.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });
      break;
    }
  }

  // Phase 2: Linear scan inside bracketed block [prev .. blockLimit - 1]
  const blockLimit = Math.min(step, n);
  const blockEnd = blockLimit - 1;

  while (prev < blockLimit) {
    const val = values[prev];
    if (val === undefined) {
      break;
    }

    comparisons++;
    arrayAccesses++;
    const norm = n > 1 ? prev / (n - 1) : 0.5;

    if (val === target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, blockEnd],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: { prev, blockEnd, phase: 'match' },
        },
        highlights: buildJumpHighlights(n, prev, blockEnd, { [prev]: 'found' }),
        pointers: [{ id: 'prev', label: 'prev', index: prev, tone: 'found' }],
        activeLines: [18],
        explanation: `Compare arr[${prev}] (${val}) === target (${target}): target found at index ${prev}!`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: norm },
      });

      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, prev],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: { foundAt: prev, comparisons },
        },
        highlights: buildJumpHighlights(n, prev, prev, { [prev]: 'found' }),
        pointers: [{ id: 'found', label: 'found', index: prev, tone: 'found' }],
        activeLines: [18],
        explanation: `Return index ${prev} after ${comparisons} total comparisons.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'complete', valueNorm: 1 },
      });
      return steps;
    }

    if (val < target) {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, blockEnd],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: { prev, blockEnd, phase: 'linear-scan' },
        },
        highlights: buildJumpHighlights(n, prev, blockEnd, { [prev]: 'compare' }),
        pointers: [{ id: 'prev', label: 'prev', index: prev, tone: 'compare' }],
        activeLines: [13, 14],
        explanation: `Linear scan inside block: arr[${prev}] (${val}) < target (${target}) — advance prev to ${prev + 1}.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });

      prev++;
      if (prev === blockLimit) {
        const pointers: PointerMarker[] = [];
        steps.push({
          id: stepId++,
          payload: {
            kind: 'memory-cells',
            cells: [...values],
            target,
            secondaryCells: [...jumpTrail],
            secondaryLabel: 'Block Tail Jumps (√n stride)',
            annotations: { prev, blockLimit, result: -1 },
          },
          highlights: buildJumpHighlights(n, n, -1),
          pointers,
          activeLines: [15],
          explanation: `Reached block boundary prev === ${blockLimit} without finding ${target}; return -1.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.2 },
        });
        return steps;
      }
    } else {
      steps.push({
        id: stepId++,
        payload: {
          kind: 'memory-cells',
          cells: [...values],
          target,
          windowRange: [prev, blockEnd],
          secondaryCells: [...jumpTrail],
          secondaryLabel: 'Block Tail Jumps (√n stride)',
          annotations: { prev, blockEnd, phase: 'overshot' },
        },
        highlights: buildJumpHighlights(n, prev, blockEnd, { [prev]: 'compare' }),
        pointers: [{ id: 'prev', label: 'prev', index: prev, tone: 'compare' }],
        activeLines: [13, 18],
        explanation: `arr[${prev}] (${val}) > target (${target}) — target does not exist in this sorted block.`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: norm },
      });
      break;
    }
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'memory-cells',
      cells: [...values],
      target,
      secondaryCells: [...jumpTrail],
      secondaryLabel: 'Block Tail Jumps (√n stride)',
      annotations: { result: -1, comparisons },
    },
    highlights: buildJumpHighlights(n, n, -1),
    activeLines: [19],
    explanation: `Target ${target} was not found; return -1.`,
    metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 0.2 },
  });

  return steps;
}

export const jumpSearchDefinition: AlgorithmDefinition<ArraySearchInput, MemoryCellPayload> = {
  id: 'A03',
  slug: 'jump-search',
  name: 'Jump Search',
  category: 'searching',
  subcategory: '1D Array Search',
  source: 'repo',
  repoPath: 'Search-Algorithms/Jump-Search.js',
  stageType: 'memory-cells',
  summary:
    'Leaps forward in √n blocks until overshooting the target, then performs a linear walk in the block.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(√n)',
    timeWorst: 'O(√n)',
    space: 'O(1)',
  },
  code: JUMP_SEARCH_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'repo-sample',
      label: 'Repo Sample (Target 13)',
      description: 'Default sorted sample from Search-Algorithms/Jump-Search.js.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'late-block',
      label: 'Late Block Leap (Target 68)',
      description: 'Demonstrates 4 √n jumps across a 16-element sequence.',
      data: {
        values: [2, 5, 9, 14, 18, 23, 29, 34, 40, 46, 51, 57, 62, 68, 75, 84],
        target: 68,
      },
    },
    {
      id: 'first-block',
      label: 'First Block Hit (Target 3)',
      description: 'Stops on the very first √n block check and walks linearly.',
      data: { values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], target: 3 },
    },
    {
      id: 'missing-target',
      label: 'Missing Inside Block (-1)',
      description: 'Overshoots inside the bracketed block and exits with -1.',
      data: { values: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], target: 12 },
    },
  ],
  parseCustomInput: parseSortedArraySearchInput,
  createRandomInput: (): ArraySearchInput => {
    const raw = Array.from({ length: 12 }, () => Math.floor(Math.random() * 90) + 2).sort(
      (a, b) => a - b
    );
    const pickExisting = Math.random() < 0.78;
    const target = pickExisting
      ? raw[Math.floor(Math.random() * raw.length)] ?? 0
      : 47;
    return { values: raw, target };
  },
  generateSteps: generateJumpSearchSteps,
};
