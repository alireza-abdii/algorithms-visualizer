import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  BanditArmState,
  BanditPayload,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface EpsilonGreedyInput {
  trueProbs: readonly number[];
  epsilon: number;
  trials: number;
  seed: number;
}

const EPSILON_GREEDY_CODE = [
  'class EpsilonGreedy {',
  '  constructor(numArms, epsilon) {',
  '    this.numArms = numArms; this.epsilon = epsilon;',
  '    this.counts = Array(numArms).fill(0);',
  '    this.values = Array(numArms).fill(0);',
  '  }',
  '  selectArm() {',
  '    if (Math.random() < this.epsilon) return Math.floor(Math.random() * this.numArms);',
  '    return this.values.indexOf(Math.max(...this.values));',
  '  }',
  '  update(arm, reward) {',
  '    const n = ++this.counts[arm];',
  '    this.values[arm] += (reward - this.values[arm]) / n;',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: EpsilonGreedyInput = {
  trueProbs: [0.1, 0.5, 0.8],
  epsilon: 0.1,
  trials: 24,
  seed: 42,
};

const BANDIT_PRESETS: readonly InputPreset<EpsilonGreedyInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (ε=0.1, [0.1, 0.5, 0.8])',
    description: 'Exact 3-arm rewards and ε=0.1 from Problems/Epsilon-Greedy.js across 24 trials.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'high-explore',
    label: 'High Exploration (ε=0.40)',
    description: 'Tries suboptimal arms 40% of rounds, narrowing uncertainty slowly.',
    data: { trueProbs: [0.15, 0.55, 0.82], epsilon: 0.4, trials: 24, seed: 109 },
  },
  {
    id: 'zero-epsilon',
    label: 'Pure Greedy Lock-In (ε=0.00)',
    description:
      'Never explores once arm 0 gets a lucky early reward — shows why exploration matters!',
    data: { trueProbs: [0.25, 0.5, 0.9], epsilon: 0, trials: 20, seed: 7 },
  },
  {
    id: 'four-arms',
    label: '4-Arm Contest (ε=0.15)',
    description: 'Compares 4 arms with close true reward rates [0.30, 0.52, 0.45, 0.72].',
    data: { trueProbs: [0.3, 0.52, 0.45, 0.72], epsilon: 0.15, trials: 28, seed: 256 },
  },
];

function createSeededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function parseEpsilonGreedyCustomInput(raw: string): EpsilonGreedyInput | null {
  const [probsPart, epsPart, trialsPart] = raw.split('|').map((s) => s.trim());
  const trueProbs = (probsPart ?? '')
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);

  if (
    trueProbs.length < 2 ||
    trueProbs.length > 6 ||
    trueProbs.some((p) => !Number.isFinite(p) || p < 0 || p > 1)
  ) {
    return null;
  }

  const epsilon = epsPart !== undefined && epsPart !== '' ? Number(epsPart) : 0.1;
  if (!Number.isFinite(epsilon) || epsilon < 0 || epsilon > 1) {
    return null;
  }

  const trials = trialsPart !== undefined && trialsPart !== '' ? Number(trialsPart) : 24;
  if (!Number.isInteger(trials) || trials < 5 || trials > 50) {
    return null;
  }

  return { trueProbs, epsilon, trials, seed: 42 };
}

export function generateEpsilonGreedySteps(
  input: EpsilonGreedyInput
): readonly VisualizationStep<BanditPayload>[] {
  const trueProbs = input.trueProbs.slice(0, 6);
  const k = Math.max(2, trueProbs.length);
  const epsilon = Math.max(0, Math.min(1, input.epsilon));
  const trials = Math.max(5, Math.min(50, Math.round(input.trials)));
  const rand = createSeededRng(input.seed);
  const steps: VisualizationStep<BanditPayload>[] = [];

  const counts = Array<number>(k).fill(0);
  const values = Array<number>(k).fill(0);
  let totalReward = 0;
  let stepId = 0;

  const snapshotArms = (): BanditArmState[] =>
    trueProbs.map((p, idx) => ({
      id: idx,
      trueProb: p,
      estimatedValue: values[idx] ?? 0,
      pullCount: counts[idx] ?? 0,
    }));

  steps.push({
    id: stepId++,
    payload: {
      kind: 'bandit',
      epsilon,
      trial: 0,
      mode: 'exploit',
      selectedArm: -1,
      reward: 0,
      arms: snapshotArms(),
    },
    highlights: {},
    activeLines: [1, 2, 3, 4, 5],
    explanation: `Initialize ${k}-armed Bandit (ε = ${epsilon.toFixed(2)}) with zero pulls and Q̂ = 0.000 estimates.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let t = 1; t <= trials; t++) {
    const u = rand();
    const isExplore = u < epsilon;
    let selectedArm = 0;

    if (isExplore) {
      selectedArm = Math.floor(rand() * k);
    } else {
      let bestVal = -Infinity;
      for (let i = 0; i < k; i++) {
        if ((values[i] ?? 0) > bestVal) {
          bestVal = values[i] ?? 0;
          selectedArm = i;
        }
      }
    }

    const pTrue = trueProbs[selectedArm] ?? 0.5;
    const reward = rand() < pTrue ? 1 : 0;
    totalReward += reward;

    const n = (counts[selectedArm] ?? 0) + 1;
    counts[selectedArm] = n;
    const prevEstimate = values[selectedArm] ?? 0;
    values[selectedArm] = prevEstimate + (reward - prevEstimate) / n;

    const armHighlights: Record<number, SemanticVizState> = {
      [selectedArm]: reward > 0 ? 'found' : 'compare',
    };

    steps.push({
      id: stepId++,
      payload: {
        kind: 'bandit',
        epsilon,
        trial: t,
        mode: isExplore ? 'explore' : 'exploit',
        selectedArm,
        reward,
        arms: snapshotArms(),
      },
      highlights: armHighlights,
      activeLines: isExplore ? [8, 12, 13] : [9, 12, 13],
      explanation: isExplore
        ? `Trial ${t}: random roll ${u.toFixed(2)} < ε (${epsilon.toFixed(2)}) → EXPLORE Arm ${selectedArm}! Reward = ${reward}, update Q̂[${selectedArm}] → ${(values[selectedArm] ?? 0).toFixed(3)}.`
        : `Trial ${t}: EXPLOIT greedy best Arm ${selectedArm} (prev Q̂=${prevEstimate.toFixed(3)}) → Reward = ${reward}, update Q̂[${selectedArm}] → ${(values[selectedArm] ?? 0).toFixed(3)}.`,
      metrics: createMetricSnapshot({
        comparisons: t,
        swaps: totalReward,
        steps: stepId,
      }),
      soundEvent: {
        type: reward > 0 ? 'found' : 'compare',
        valueNorm: (selectedArm + 1) / k,
      },
    });
  }

  let bestEstArm = 0;
  for (let i = 1; i < k; i++) {
    if ((values[i] ?? 0) > (values[bestEstArm] ?? 0)) bestEstArm = i;
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'bandit',
      epsilon,
      trial: trials,
      mode: 'exploit',
      selectedArm: bestEstArm,
      reward: 1,
      arms: snapshotArms(),
    },
    highlights: { [bestEstArm]: 'found' },
    activeLines: [13],
    explanation: `Finished ${trials} trials (cumulative reward = ${totalReward}/${trials}). Learned highest Q̂ arm: Arm ${bestEstArm} (Q̂=${(values[bestEstArm] ?? 0).toFixed(3)} vs true p*=${trueProbs[bestEstArm]?.toFixed(2)}).`,
    metrics: createMetricSnapshot({
      comparisons: trials,
      swaps: totalReward,
      steps: stepId,
    }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const epsilonGreedyDefinition: AlgorithmDefinition<EpsilonGreedyInput, BanditPayload> = {
  id: 'P19',
  slug: 'epsilon-greedy',
  name: 'Epsilon-Greedy Bandit',
  category: 'greedy',
  subcategory: 'Greedy & Bandits',
  source: 'repo',
  repoPath: 'Problems/Epsilon-Greedy.js',
  stageType: 'bandit',
  summary:
    'Balances random ε exploration and greedy 1-ε exploitation while updating empirical arm estimates.',
  complexity: {
    timeBest: 'O(T · K)',
    timeAverage: 'O(T · K)',
    timeWorst: 'O(T · K)',
    space: 'O(K)',
  },
  code: EPSILON_GREEDY_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: BANDIT_PRESETS,
  parseCustomInput: parseEpsilonGreedyCustomInput,
  createRandomInput: (): EpsilonGreedyInput => ({
    trueProbs: Array.from({ length: 3 }, () => Number((Math.random() * 0.75 + 0.15).toFixed(2))),
    epsilon: 0.15,
    trials: 24,
    seed: Math.floor(Math.random() * 900) + 10,
  }),
  generateSteps: generateEpsilonGreedySteps,
};
