import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GeometryPlanePayload,
  GeometryPoint,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface RawPoint2D {
  x: number;
  y: number;
}

export type ClosestPairInput = readonly RawPoint2D[];

const CLOSEST_PAIR_CODE = [
  'const euclideanDistance = (p1, p2) =>',
  '  Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);',
  '',
  'const bruteForceClosest = (points) => {',
  '  let minDist = Infinity, closestPair = null;',
  '  for (let i = 0; i < points.length; i++) {',
  '    for (let j = i + 1; j < points.length; j++) {',
  '      const dist = euclideanDistance(points[i], points[j]);',
  '      if (dist < minDist) { minDist = dist; closestPair = [points[i], points[j]]; }',
  '    }',
  '  }',
  '  return { minDist, closestPair };',
  '};',
  '',
  'const closestPairDivideAndConquer = (points) => {',
  '  points.sort((a, b) => a.x - b.x);',
  '  const closestUtil = (px) => {',
  '    if (px.length <= 3) return bruteForceClosest(px);',
  '    const mid = Math.floor(px.length / 2), midPoint = px[mid];',
  '    const leftRes = closestUtil(px.slice(0, mid));',
  '    const rightRes = closestUtil(px.slice(mid));',
  '    let minDist = Math.min(leftRes.minDist, rightRes.minDist);',
  '    let closestPair = leftRes.minDist < rightRes.minDist ? leftRes.closestPair : rightRes.closestPair;',
  '    const strip = px.filter((p) => Math.abs(p.x - midPoint.x) < minDist).sort((a, b) => a.y - b.y);',
  '    for (let i = 0; i < strip.length; i++) {',
  '      for (let j = i + 1; j < strip.length && (strip[j].y - strip[i].y) < minDist; j++) {',
  '        const dist = euclideanDistance(strip[i], strip[j]);',
  '        if (dist < minDist) { minDist = dist; closestPair = [strip[i], strip[j]]; }',
  '      }',
  '    }',
  '    return { minDist, closestPair };',
  '  };',
  '  return closestUtil(points);',
  '};',
].join('\n');

const REPO_POINTS: ClosestPairInput = [
  { x: 2, y: 3 },
  { x: 12, y: 30 },
  { x: 40, y: 50 },
  { x: 5, y: 1 },
  { x: 12, y: 10 },
  { x: 3, y: 4 },
];

const CLOSEST_PAIR_PRESETS: readonly InputPreset<ClosestPairInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample (6 points, δ = 1.414)',
    description: 'Exact 6 points from Closest-Pair-of-Points.js; minimum chord is (2,3)–(3,4).',
    data: REPO_POINTS,
  },
  {
    id: 'strip-winner',
    label: '2δ Strip Winner (8 points)',
    description:
      'Left/right halves have δ=6 each, but the closest pair crosses the split line at δ=2.',
    data: [
      { x: 4, y: 6 },
      { x: 10, y: 16 },
      { x: 14, y: 26 },
      { x: 19, y: 15 },
      { x: 21, y: 15 },
      { x: 28, y: 6 },
      { x: 32, y: 26 },
      { x: 40, y: 18 },
    ],
  },
  {
    id: 'clustered-grid',
    label: 'Dual Cluster Plane (10 points)',
    description: 'Tests multi-level divide-and-conquer recursion across 10 distributed points.',
    data: [
      { x: 3, y: 8 },
      { x: 7, y: 22 },
      { x: 11, y: 15 },
      { x: 16, y: 4 },
      { x: 20, y: 28 },
      { x: 24, y: 12 },
      { x: 29, y: 24 },
      { x: 31, y: 21 },
      { x: 38, y: 7 },
      { x: 44, y: 32 },
    ],
  },
];

export function parseClosestPairInput(raw: string): ClosestPairInput | null {
  const chunks = raw
    .split(/[;|]+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const parsed: RawPoint2D[] = [];
  for (const chunk of chunks) {
    const cleaned = chunk.replace(/[()[\]]/g, '').trim();
    const coords = cleaned
      .split(/[,\s]+/)
      .filter(Boolean)
      .map(Number);
    if (coords.length !== 2 || coords.some((c) => !Number.isFinite(c))) {
      return null;
    }
    parsed.push({ x: coords[0]!, y: coords[1]! });
  }

  if (parsed.length < 3 || parsed.length > 14) {
    return null;
  }

  return parsed;
}

export function createRandomClosestPairInput(): ClosestPairInput {
  const seen = new Set<string>();
  const out: RawPoint2D[] = [];
  while (out.length < 8) {
    const x = Math.floor(Math.random() * 44) + 2;
    const y = Math.floor(Math.random() * 40) + 2;
    const key = `${x},${y}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ x, y });
    }
  }
  return out;
}

interface LabeledPoint extends GeometryPoint {
  orderIndex: number;
}

function euclidean(a: LabeledPoint, b: LabeledPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function generateClosestPairSteps(
  input: ClosestPairInput
): readonly VisualizationStep<GeometryPlanePayload>[] {
  const basePoints: LabeledPoint[] = input.map((pt, idx) => ({
    id: `P${idx}`,
    x: pt.x,
    y: pt.y,
    orderIndex: idx,
  }));

  const steps: VisualizationStep<GeometryPlanePayload>[] = [];
  let comparisons = 0;
  let stepId = 0;
  let recursionDepth = 0;

  const toPayloadPoints = (): GeometryPoint[] =>
    basePoints.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y }));

  if (basePoints.length < 2) {
    return [
      {
        id: 0,
        payload: { kind: 'geometry-plane', points: toPayloadPoints() },
        highlights: {},
        activeLines: [15],
        explanation: 'At least 2 points are needed to measure a closest pair.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  steps.push({
    id: stepId++,
    payload: { kind: 'geometry-plane', points: toPayloadPoints() },
    highlights: {},
    activeLines: [15],
    explanation: `Start Closest Pair Divide & Conquer with ${basePoints.length} points on the 2D plane.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  const sortedByX = [...basePoints].sort((a, b) => a.x - b.x || a.y - b.y);

  steps.push({
    id: stepId++,
    payload: {
      kind: 'geometry-plane',
      points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
    },
    highlights: Object.fromEntries(sortedByX.map((pt) => [pt.id, 'active' as SemanticVizState])),
    activeLines: [16],
    explanation: `Sort all ${sortedByX.length} points ascending by x-coordinate before splitting.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId }),
  });

  const makeScopeHighlights = (
    activeSet: Set<string>,
    overrides: Record<string, SemanticVizState> = {}
  ): Record<string, SemanticVizState> => {
    const out: Record<string, SemanticVizState> = {};
    for (const pt of sortedByX) {
      out[pt.id] = overrides[pt.id] ?? (activeSet.has(pt.id) ? 'active' : 'eliminated');
    }
    return out;
  };

  interface SubResult {
    minDist: number;
    pair: [LabeledPoint, LabeledPoint];
  }

  const solve = (px: LabeledPoint[], sideLabel: string): SubResult => {
    recursionDepth++;
    const scopeIds = new Set(px.map((p) => p.id));

    if (px.length <= 3) {
      let minDist = Infinity;
      let bestPair: [LabeledPoint, LabeledPoint] = [px[0]!, px[1] ?? px[0]!];

      steps.push({
        id: stepId++,
        payload: {
          kind: 'geometry-plane',
          points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
        },
        highlights: makeScopeHighlights(scopeIds),
        activeLines: [4, 18],
        explanation: `Base case (${sideLabel}, n=${px.length} ≤ 3): run brute-force pair checks inside [${px.map((p) => p.id).join(', ')}].`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth }),
      });

      for (let i = 0; i < px.length; i++) {
        for (let j = i + 1; j < px.length; j++) {
          const a = px[i]!;
          const b = px[j]!;
          const dist = euclidean(a, b);
          comparisons++;
          const improved = dist < minDist;
          if (improved) {
            minDist = dist;
            bestPair = [a, b];
          }

          steps.push({
            id: stepId++,
            payload: {
              kind: 'geometry-plane',
              points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
              activePair: [a.id, b.id],
              bestPair: Number.isFinite(minDist) ? [bestPair[0].id, bestPair[1].id] : undefined,
              minDistance: Number.isFinite(minDist) ? minDist : undefined,
            },
            highlights: makeScopeHighlights(scopeIds, {
              [bestPair[0].id]: 'found',
              [bestPair[1].id]: 'found',
              ...(improved ? {} : { [a.id]: 'compare', [b.id]: 'compare' }),
            }),
            activeLines: improved ? [8, 9] : [7, 8],
            explanation: improved
              ? `Compare (${a.id}, ${b.id}) → d = ${dist.toFixed(3)} < previous best. New local δ = ${dist.toFixed(3)}.`
              : `Compare (${a.id}, ${b.id}) → d = ${dist.toFixed(3)} ≥ current δ = ${minDist.toFixed(3)}.`,
            metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth }),
            soundEvent: {
              type: improved ? 'found' : 'compare',
              valueNorm: Math.max(0.1, Math.min(1, 1 / Math.max(1, dist * 0.25))),
            },
          });
        }
      }

      recursionDepth--;
      return { minDist, pair: bestPair };
    }

    const mid = Math.floor(px.length / 2);
    const midPoint = px[mid]!;
    const leftPart = px.slice(0, mid);
    const rightPart = px.slice(mid);

    steps.push({
      id: stepId++,
      payload: {
        kind: 'geometry-plane',
        points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
        splitX: midPoint.x,
      },
      highlights: makeScopeHighlights(scopeIds, { [midPoint.id]: 'pivot' }),
      activeLines: [19, 20, 21],
      explanation: `Divide ${sideLabel} (n=${px.length}) at midpoint ${midPoint.id} (x = ${midPoint.x}): Left(${leftPart.length}) and Right(${rightPart.length}).`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth }),
    });

    const leftRes = solve(leftPart, `${sideLabel}→L`);
    const rightRes = solve(rightPart, `${sideLabel}→R`);

    let minDist = Math.min(leftRes.minDist, rightRes.minDist);
    let bestPair: [LabeledPoint, LabeledPoint] =
      leftRes.minDist <= rightRes.minDist ? leftRes.pair : rightRes.pair;

    const strip = px
      .filter((point) => Math.abs(point.x - midPoint.x) < minDist)
      .sort((a, b) => a.y - b.y);

    const stripOverrides: Record<string, SemanticVizState> = {
      [bestPair[0].id]: 'found',
      [bestPair[1].id]: 'found',
    };
    for (const sp of strip) {
      if (sp.id !== bestPair[0].id && sp.id !== bestPair[1].id) {
        stripOverrides[sp.id] = 'pivot';
      }
    }

    steps.push({
      id: stepId++,
      payload: {
        kind: 'geometry-plane',
        points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
        splitX: midPoint.x,
        stripWidth: 2 * minDist,
        bestPair: [bestPair[0].id, bestPair[1].id],
        minDistance: minDist,
      },
      highlights: makeScopeHighlights(scopeIds, stripOverrides),
      activeLines: [22, 23, 24],
      explanation: `Combine halves: min(left=${leftRes.minDist.toFixed(3)}, right=${rightRes.minDist.toFixed(3)}) gives δ = ${minDist.toFixed(3)}. Found ${strip.length} point(s) inside 2δ strip around x = ${midPoint.x}.`,
      metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth }),
    });

    for (let i = 0; i < strip.length; i++) {
      const a = strip[i]!;
      for (let j = i + 1; j < strip.length && strip[j]!.y - a.y < minDist; j++) {
        const b = strip[j]!;
        const dist = euclidean(a, b);
        comparisons++;
        const improved = dist < minDist;
        if (improved) {
          minDist = dist;
          bestPair = [a, b];
        }

        const pairOverrides: Record<string, SemanticVizState> = {};
        for (const sp of strip) {
          pairOverrides[sp.id] = 'pivot';
        }
        pairOverrides[bestPair[0].id] = 'found';
        pairOverrides[bestPair[1].id] = 'found';
        if (!improved) {
          pairOverrides[a.id] = 'compare';
          pairOverrides[b.id] = 'compare';
        }

        steps.push({
          id: stepId++,
          payload: {
            kind: 'geometry-plane',
            points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
            splitX: midPoint.x,
            stripWidth: 2 * minDist,
            activePair: [a.id, b.id],
            bestPair: [bestPair[0].id, bestPair[1].id],
            minDistance: minDist,
          },
          highlights: makeScopeHighlights(scopeIds, pairOverrides),
          activeLines: improved ? [26, 27, 28] : [26, 27],
          explanation: improved
            ? `Strip check (${a.id}, ${b.id}) across x=${midPoint.x} found closer distance ${dist.toFixed(3)}! Updated δ = ${minDist.toFixed(3)}.`
            : `Strip check (${a.id}, ${b.id}) yields d = ${dist.toFixed(3)} ≥ δ = ${minDist.toFixed(3)}.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth }),
          soundEvent: {
            type: improved ? 'found' : 'compare',
            valueNorm: Math.max(0.1, Math.min(1, 1 / Math.max(1, dist * 0.25))),
          },
        });
      }
    }

    recursionDepth--;
    return { minDist, pair: bestPair };
  };

  const finalResult = solve(sortedByX, 'Root');

  const finalHighlights: Record<string, SemanticVizState> = {};
  for (const pt of sortedByX) {
    finalHighlights[pt.id] =
      pt.id === finalResult.pair[0].id || pt.id === finalResult.pair[1].id ? 'found' : 'eliminated';
  }

  steps.push({
    id: stepId++,
    payload: {
      kind: 'geometry-plane',
      points: sortedByX.map((pt) => ({ id: pt.id, x: pt.x, y: pt.y })),
      bestPair: [finalResult.pair[0].id, finalResult.pair[1].id],
      minDistance: finalResult.minDist,
    },
    highlights: finalHighlights,
    activeLines: [31, 33],
    explanation: `Complete! Closest pair is ${finalResult.pair[0].id} (${finalResult.pair[0].x}, ${finalResult.pair[0].y}) and ${finalResult.pair[1].id} (${finalResult.pair[1].x}, ${finalResult.pair[1].y}) with Euclidean distance δ = ${finalResult.minDist.toFixed(4)}.`,
    metrics: createMetricSnapshot({ comparisons, steps: stepId, recursionDepth: 0 }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const closestPairOfPointsDefinition: AlgorithmDefinition<
  ClosestPairInput,
  GeometryPlanePayload
> = {
  id: 'P20',
  slug: 'closest-pair-of-points',
  name: 'Closest Pair of Points',
  category: 'divide-and-conquer',
  subcategory: 'Divide & Conquer & Matrix Algebra',
  paradigm: 'Divide & Conquer',
  source: 'repo',
  repoPath: 'Problems/Closest-Pair-of-Points.js',
  stageType: 'geometry-plane',
  summary:
    'Divides 2D points recursively along x-midpoints and checks candidate pairs inside the 2δ center strip.',
  complexity: {
    timeBest: 'O(n log n)',
    timeAverage: 'O(n log² n)',
    timeWorst: 'O(n log² n)',
    space: 'O(n)',
  },
  code: CLOSEST_PAIR_CODE,
  defaultInput: REPO_POINTS,
  presets: CLOSEST_PAIR_PRESETS,
  parseCustomInput: parseClosestPairInput,
  createRandomInput: createRandomClosestPairInput,
  generateSteps: generateClosestPairSteps,
};
