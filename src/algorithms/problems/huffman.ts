import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  InputPreset,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export interface HuffmanInput {
  text: string;
}

interface HNode {
  id: string;
  char: string | null;
  freq: number;
  left: HNode | null;
  right: HNode | null;
}

const HUFFMAN_CODE = [
  'const huffmanEncoding = (input) => {',
  '  const freqMap = {};',
  '  for (const ch of input) freqMap[ch] = (freqMap[ch] || 0) + 1;',
  '',
  '  const pq = Object.entries(freqMap).map(([ch, freq]) => new Node(ch, freq));',
  '  pq.sort((a, b) => a.freq - b.freq);',
  '',
  '  while (pq.length > 1) {',
  '    const left = pq.shift(), right = pq.shift();',
  '    const merged = new Node(null, left.freq + right.freq, left, right);',
  '    pq.push(merged); pq.sort((a, b) => a.freq - b.freq);',
  '  }',
  '  const codes = generateCodes(pq[0], "");',
  '  const encoded = [...input].map((ch) => codes[ch]).join("");',
  '  return { codes, encoded };',
  '};',
].join('\n');

const DEFAULT_INPUT: HuffmanInput = {
  text: 'huffman coding algorithm',
};

const HUFFMAN_PRESETS: readonly InputPreset<HuffmanInput>[] = [
  {
    id: 'repo-sample',
    label: 'Repo Sample ("huffman coding algorithm")',
    description: 'Default string from Problems/Huffman.js compressing characters by frequency.',
    data: DEFAULT_INPUT,
  },
  {
    id: 'skewed-freq',
    label: 'Skewed Frequencies ("aaaaabbbccd")',
    description: 'Shows extreme 1-bit ("0") code assignment to highest-frequency letter "a".',
    data: { text: 'aaaaabbbccd' },
  },
  {
    id: 'abracadabra',
    label: 'Classic ("abracadabra")',
    description: 'Compact 5-symbol alphabet contrasting variable-length prefix codes.',
    data: { text: 'abracadabra' },
  },
  {
    id: 'uniform',
    label: 'Uniform Alphabet ("abcdef")',
    description: 'Equal frequencies produce balanced near-fixed-length bitstrings.',
    data: { text: 'abcdef' },
  },
];

export function parseHuffmanCustomInput(raw: string): HuffmanInput | null {
  const cleaned = raw.trim().slice(0, 36);
  if (cleaned.length < 2) return null;
  return { text: cleaned };
}

function buildForestGraphPayload(
  forest: readonly HNode[],
  nodeStates: Record<string, SemanticVizState>,
  edgeStates: Record<string, SemanticVizState>,
  codebook?: Record<string, string | number>,
  auxArray?: readonly (number | string)[],
  pqLabels?: readonly string[]
): GraphTreePayload {
  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];
  const xCoords = new Map<string, number>();
  let leafSlot = 0;

  function place(node: HNode): number {
    if (!node.left && !node.right) {
      const x = 44 + leafSlot * 60;
      leafSlot++;
      xCoords.set(node.id, x);
      return x;
    }
    const lx = node.left ? place(node.left) : undefined;
    const rx = node.right ? place(node.right) : undefined;
    const mid =
      lx !== undefined && rx !== undefined
        ? Math.round((lx + rx) / 2)
        : (lx ?? rx ?? 44);
    xCoords.set(node.id, mid);
    return mid;
  }

  for (const root of forest) {
    place(root);
  }

  function collect(node: HNode, depth: number): void {
    const isLeaf = node.char !== null;
    const displayChar = node.char === ' ' ? '␣' : node.char;
    nodes.push({
      id: node.id,
      label: isLeaf ? `'${displayChar}'` : String(node.freq),
      x: xCoords.get(node.id) ?? 44,
      y: 40 + depth * 68,
      badge: isLeaf ? `f:${node.freq}` : undefined,
      state: nodeStates[node.id] ?? (isLeaf ? 'sorted' : 'default'),
    });

    if (node.left) {
      const eId = `${node.id}->${node.left.id}`;
      edges.push({
        id: eId,
        from: node.id,
        to: node.left.id,
        label: '0',
        state: edgeStates[eId] ?? 'default',
      });
      collect(node.left, depth + 1);
    }
    if (node.right) {
      const eId = `${node.id}->${node.right.id}`;
      edges.push({
        id: eId,
        from: node.id,
        to: node.right.id,
        label: '1',
        state: edgeStates[eId] ?? 'default',
      });
      collect(node.right, depth + 1);
    }
  }

  for (const root of forest) {
    collect(root, 0);
  }

  return {
    kind: 'graph-tree',
    nodes,
    edges,
    directed: true,
    ...(auxArray !== undefined ? { backingArray: auxArray } : {}),
    ...(pqLabels !== undefined
      ? {
          auxiliaryQueueOrStack: pqLabels,
          auxiliaryLabel: 'Priority Queue Subtrees (ascending freq)',
        }
      : {}),
    ...(codebook ? { distanceTable: codebook } : {}),
  };
}

export function generateHuffmanSteps(
  input: HuffmanInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const text = input.text.slice(0, 36);
  const steps: VisualizationStep<GraphTreePayload>[] = [];

  if (text.length === 0) {
    return [
      {
        id: 0,
        payload: { kind: 'graph-tree', nodes: [], edges: [] },
        highlights: {},
        activeLines: [1],
        explanation: 'Empty string.',
        metrics: createMetricSnapshot({ steps: 1 }),
      },
    ];
  }

  const freqMap: Record<string, number> = {};
  for (const ch of text) {
    freqMap[ch] = (freqMap[ch] ?? 0) + 1;
  }

  let uid = 0;
  let comparisons = 0;
  let swaps = 0;
  let stepId = 0;

  const pq: HNode[] = Object.entries(freqMap)
    .sort(([, fa], [, fb]) => fa - fb)
    .map(([ch, freq]) => ({
      id: `hn-${uid++}`,
      char: ch,
      freq,
      left: null,
      right: null,
    }));

  const formatPq = () =>
    pq.map((node) =>
      node.char !== null ? `'${node.char === ' ' ? '␣' : node.char}':${node.freq}` : `Σ(${node.freq})`
    );

  const freqTable: Record<string, number | string> = {};
  for (const [ch, freq] of Object.entries(freqMap)) {
    freqTable[ch === ' ' ? '␣' : ch] = `freq=${freq}`;
  }

  steps.push({
    id: stepId++,
    payload: buildForestGraphPayload(pq, {}, {}, freqTable, undefined, formatPq()),
    highlights: {},
    activeLines: [2, 3, 5, 6],
    explanation: `Counted ${Object.keys(freqMap).length} distinct symbols over ${text.length} chars; sorted singleton nodes ascending by frequency.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  while (pq.length > 1) {
    const left = pq.shift()!;
    const right = pq.shift()!;
    comparisons += 2;
    swaps++;

    const merged: HNode = {
      id: `hn-${uid++}`,
      char: null,
      freq: left.freq + right.freq,
      left,
      right,
    };

    pq.push(merged);
    pq.sort((a, b) => a.freq - b.freq);

    const nStates: Record<string, SemanticVizState> = {
      [merged.id]: 'found',
      [left.id]: 'active',
      [right.id]: 'pivot',
    };
    const eStates: Record<string, SemanticVizState> = {
      [`${merged.id}->${left.id}`]: 'active',
      [`${merged.id}->${right.id}`]: 'pivot',
    };

    steps.push({
      id: stepId++,
      payload: buildForestGraphPayload(pq, nStates, eStates, freqTable, undefined, formatPq()),
      highlights: nStates,
      activeLines: [8, 9, 10, 11],
      explanation: `Merge two lowest-freq subtrees (${left.freq} + ${right.freq}) → internal node freq = ${merged.freq} (edges: left='0', right='1').`,
      metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
      soundEvent: { type: 'swap', valueNorm: Math.min(1, merged.freq / text.length) },
    });
  }

  const root = pq[0];
  const codes: Record<string, string> = {};
  function assignCodes(node: HNode | null | undefined, prefix: string): void {
    if (!node) return;
    if (node.char !== null) {
      codes[node.char] = prefix || '0';
      return;
    }
    assignCodes(node.left, prefix + '0');
    assignCodes(node.right, prefix + '1');
  }
  assignCodes(root, '');

  const displayCodes: Record<string, string> = {};
  for (const [ch, code] of Object.entries(codes)) {
    displayCodes[ch === ' ' ? '␣' : ch] = code;
  }

  const encodedChunks = Array.from(text).map((ch) => codes[ch] ?? '');
  const totalBits = encodedChunks.join('').length;
  const fixedBits = text.length * 8;
  const savingsPct = Math.round(((fixedBits - totalBits) / Math.max(1, fixedBits)) * 100);

  steps.push({
    id: stepId++,
    payload: buildForestGraphPayload(
      root ? [root] : [],
      root ? { [root.id]: 'found' } : {},
      {},
      displayCodes,
      encodedChunks,
      [`Total: ${totalBits} bits vs ${fixedBits} ASCII (${savingsPct}% smaller)`]
    ),
    highlights: {},
    activeLines: [13, 14, 15],
    explanation: `Huffman Codebook complete! Compressed "${text}" into ${totalBits} bits (${savingsPct}% savings vs 8-bit ASCII).`,
    metrics: createMetricSnapshot({ comparisons, swaps, steps: stepId }),
    soundEvent: { type: 'complete', valueNorm: 1 },
  });

  return steps;
}

export const huffmanDefinition: AlgorithmDefinition<HuffmanInput, GraphTreePayload> = {
  id: 'P18',
  slug: 'huffman-coding',
  name: 'Huffman Coding',
  category: 'problems',
  subcategory: 'Greedy & Bandits',
  source: 'repo',
  repoPath: 'Problems/Huffman.js',
  stageType: 'graph-tree',
  summary:
    'Repeatedly merges the two lowest-frequency nodes to synthesize optimal variable-length prefix codes.',
  complexity: {
    timeBest: 'O(n + k log k)',
    timeAverage: 'O(n + k log k)',
    timeWorst: 'O(n + k log k)',
    space: 'O(k)',
  },
  code: HUFFMAN_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: HUFFMAN_PRESETS,
  parseCustomInput: parseHuffmanCustomInput,
  createRandomInput: (): HuffmanInput => {
    const words = ['greedy prefix codes', 'binary tree compression', 'optimal bit encoding'];
    return { text: words[Math.floor(Math.random() * words.length)] ?? 'abracadabra' };
  },
  generateSteps: generateHuffmanSteps,
};
