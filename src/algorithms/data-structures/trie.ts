import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  GraphEdgeItem,
  GraphNodeItem,
  GraphTreePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type TrieOperation =
  | { op: 'insert'; word: string }
  | { op: 'search'; word: string }
  | { op: 'startsWith'; prefix: string }
  | { op: 'clear' };

export interface TrieInput {
  operations: readonly TrieOperation[];
}

interface TrieNode {
  id: string;
  char: string;
  isEndOfWord: boolean;
  children: Map<string, TrieNode>;
}

const TRIE_CODE = [
  'class Trie {',
  '  constructor() { this.root = { char: "∅", children: new Map(), isEnd: false }; }',
  '  insert(word) {',
  '    let node = this.root;',
  '    for (const ch of word) {',
  '      if (!node.children.has(ch)) node.children.set(ch, createNode(ch));',
  '      node = node.children.get(ch);',
  '    }',
  '    node.isEnd = true;',
  '  }',
  '  search(word) {',
  '    let node = this.root;',
  '    for (const ch of word) { if (!node.children.has(ch)) return false; node = node.children.get(ch); }',
  '    return node.isEnd;',
  '  }',
  '  startsWith(prefix) {',
  '    let node = this.root;',
  '    for (const ch of prefix) { if (!node.children.has(ch)) return []; node = node.children.get(ch); }',
  '    return collectWords(node, prefix);',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: TrieInput = {
  operations: [
    { op: 'insert', word: 'cat' },
    { op: 'insert', word: 'car' },
    { op: 'insert', word: 'card' },
    { op: 'insert', word: 'dog' },
    { op: 'search', word: 'car' },
    { op: 'search', word: 'ca' },
    { op: 'startsWith', prefix: 'ca' },
  ],
};

function sanitizeWord(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 10);
  return cleaned.length > 0 ? cleaned : null;
}

function countTrieWords(node: TrieNode): number {
  let count = node.isEndOfWord ? 1 : 0;
  for (const child of node.children.values()) {
    count += countTrieWords(child);
  }
  return count;
}

function countTrieNodes(node: TrieNode): number {
  let count = 1;
  for (const child of node.children.values()) {
    count += countTrieNodes(child);
  }
  return count;
}

function collectSubtreeWords(node: TrieNode, prefix: string, idsOut: Set<string>): string[] {
  const words: string[] = [];
  idsOut.add(node.id);
  if (node.isEndOfWord) {
    words.push(prefix);
  }
  const sortedEntries = [...node.children.entries()].sort(([a], [b]) => a.localeCompare(b));
  for (const [ch, child] of sortedEntries) {
    words.push(...collectSubtreeWords(child, prefix + ch, idsOut));
  }
  return words;
}

function buildTriePayload(
  root: TrieNode,
  nodeStates: Record<string, SemanticVizState> = {},
  edgeStates: Record<string, SemanticVizState> = {},
  autocompleteWords?: readonly string[],
  auxLabel?: string,
  telemetry?: Record<string, string | number>
): GraphTreePayload {
  const nodes: GraphNodeItem[] = [];
  const edges: GraphEdgeItem[] = [];
  const xCoords = new Map<string, number>();
  let leafRank = 0;

  function computeX(node: TrieNode): number {
    const children = [...node.children.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, child]) => child);
    if (children.length === 0) {
      const x = 48 + leafRank * 68;
      leafRank++;
      xCoords.set(node.id, x);
      return x;
    }
    const childXs = children.map((child) => computeX(child));
    const minX = childXs[0] ?? 48;
    const maxX = childXs[childXs.length - 1] ?? 48;
    const midX = Math.round((minX + maxX) / 2);
    xCoords.set(node.id, midX);
    return midX;
  }

  computeX(root);

  function collectGraph(node: TrieNode, depth: number): void {
    const defaultState: SemanticVizState = node.isEndOfWord ? 'sorted' : 'default';
    nodes.push({
      id: node.id,
      label: node.char,
      x: xCoords.get(node.id) ?? 48,
      y: 38 + depth * 74,
      state: nodeStates[node.id] ?? defaultState,
      ...(node.isEndOfWord ? { badge: 'EOW' } : {}),
    });

    const sortedChildren = [...node.children.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const [ch, child] of sortedChildren) {
      const eId = `${node.id}->${child.id}`;
      edges.push({
        id: eId,
        from: node.id,
        to: child.id,
        label: ch,
        state: edgeStates[eId] ?? 'default',
      });
      collectGraph(child, depth + 1);
    }
  }

  collectGraph(root, 0);

  return {
    kind: 'graph-tree',
    nodes,
    edges,
    directed: true,
    ...(autocompleteWords !== undefined ? { auxiliaryQueueOrStack: autocompleteWords } : {}),
    ...(auxLabel ? { auxiliaryLabel: auxLabel } : {}),
    ...(telemetry ? { distanceTable: telemetry } : {}),
  };
}

export function parseTrieCustomInput(raw: string): TrieInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 20) {
    return null;
  }

  const operations: TrieOperation[] = [];
  for (const token of tokens) {
    const insMatch = /^(?:insert|add)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (insMatch?.[1]) {
      const word = sanitizeWord(insMatch[1]);
      if (!word) return null;
      operations.push({ op: 'insert', word });
      continue;
    }

    const searchMatch = /^(?:search|find)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (searchMatch?.[1]) {
      const word = sanitizeWord(searchMatch[1]);
      if (!word) return null;
      operations.push({ op: 'search', word });
      continue;
    }

    const prefixMatch = /^(?:startsWith|prefix|auto)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (prefixMatch?.[1]) {
      const prefix = sanitizeWord(prefixMatch[1]);
      if (!prefix) return null;
      operations.push({ op: 'startsWith', prefix });
      continue;
    }

    if (token.toLowerCase().replace(/[()]/g, '') === 'clear') {
      operations.push({ op: 'clear' });
      continue;
    }

    const word = sanitizeWord(token);
    if (!word) return null;
    operations.push({ op: 'insert', word });
  }

  return { operations };
}

export function generateTrieSteps(
  input: TrieInput
): readonly VisualizationStep<GraphTreePayload>[] {
  const steps: VisualizationStep<GraphTreePayload>[] = [];
  let root: TrieNode = { id: 'root', char: '∅', isEndOfWord: false, children: new Map() };
  let comparisons = 0;
  let stepId = 0;

  steps.push({
    id: stepId++,
    payload: buildTriePayload(root, {}, {}, undefined, undefined, { words: 0, nodes: 1 }),
    highlights: {},
    activeLines: [1, 2],
    explanation: 'Initialize empty Trie with root sentinel "∅" (isEnd = false).',
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'insert') {
      let curr = root;
      const edgeStates: Record<string, SemanticVizState> = {};

      for (let i = 0; i < operation.word.length; i++) {
        const ch = operation.word[i] ?? '';
        comparisons++;
        const existed = curr.children.has(ch);
        let next = curr.children.get(ch);
        if (!next) {
          next = {
            id: `${curr.id}-${ch}`,
            char: ch,
            isEndOfWord: false,
            children: new Map(),
          };
          curr.children.set(ch, next);
        }
        const edgeId = `${curr.id}->${next.id}`;
        edgeStates[edgeId] = existed ? 'pivot' : 'active';

        steps.push({
          id: stepId++,
          payload: buildTriePayload(
            root,
            { [next.id]: existed ? 'pivot' : 'active' },
            edgeStates,
            undefined,
            undefined,
            { insert: operation.word, char: `'${ch}'`, branch: existed ? 'reuse' : 'new node' }
          ),
          highlights: { [next.id]: existed ? 'pivot' : 'active' },
          activeLines: existed ? [6, 7] : [5, 6, 7],
          explanation: existed
            ? `insert("${operation.word}"): shared prefix edge '${ch}' already exists — reuse node.`
            : `insert("${operation.word}"): allocate new child node '${ch}' along prefix path.`,
          metrics: createMetricSnapshot({ comparisons, recursionDepth: i + 1, steps: stepId }),
          soundEvent: {
            type: existed ? 'compare' : 'swap',
            valueNorm: (i + 1) / operation.word.length,
          },
        });
        curr = next;
      }

      curr.isEndOfWord = true;
      steps.push({
        id: stepId++,
        payload: buildTriePayload(root, { [curr.id]: 'found' }, edgeStates, undefined, undefined, {
          words: countTrieWords(root),
          nodes: countTrieNodes(root),
        }),
        highlights: { [curr.id]: 'found' },
        activeLines: [9],
        explanation: `Mark node '${curr.char}' as End-of-Word (EOW) for "${operation.word}".`,
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: 0.9 },
      });
    } else if (operation.op === 'search') {
      let curr: TrieNode = root;
      const edgeStates: Record<string, SemanticVizState> = {};
      let brokeEarly = false;

      for (let i = 0; i < operation.word.length; i++) {
        const ch = operation.word[i] ?? '';
        comparisons++;
        const next: TrieNode | undefined = curr.children.get(ch);
        if (!next) {
          steps.push({
            id: stepId++,
            payload: buildTriePayload(
              root,
              { [curr.id]: 'swap' },
              edgeStates,
              undefined,
              undefined,
              { search: operation.word, result: 'false (no edge)' }
            ),
            highlights: { [curr.id]: 'swap' },
            activeLines: [13],
            explanation: `search("${operation.word}"): missing edge '${ch}' from '${curr.char}' — return false.`,
            metrics: createMetricSnapshot({ comparisons, recursionDepth: i + 1, steps: stepId }),
            soundEvent: { type: 'complete', valueNorm: 0.2 },
          });
          brokeEarly = true;
          break;
        }
        const edgeId = `${curr.id}->${next.id}`;
        edgeStates[edgeId] = 'active';
        steps.push({
          id: stepId++,
          payload: buildTriePayload(
            root,
            { [next.id]: 'compare' },
            edgeStates,
            undefined,
            undefined,
            {
              search: operation.word,
              matchedChar: ch,
            }
          ),
          highlights: { [next.id]: 'compare' },
          activeLines: [13],
          explanation: `Follow edge '${ch}' to node (${i + 1}/${operation.word.length}).`,
          metrics: createMetricSnapshot({ comparisons, recursionDepth: i + 1, steps: stepId }),
          soundEvent: { type: 'compare', valueNorm: (i + 1) / operation.word.length },
        });
        curr = next;
      }

      if (!brokeEarly && curr) {
        const isWord = curr.isEndOfWord;
        steps.push({
          id: stepId++,
          payload: buildTriePayload(
            root,
            { [curr.id]: isWord ? 'found' : 'compare' },
            edgeStates,
            undefined,
            undefined,
            { search: operation.word, isEnd: isWord ? 'true' : 'false' }
          ),
          highlights: { [curr.id]: isWord ? 'found' : 'compare' },
          activeLines: [14],
          explanation: isWord
            ? `search("${operation.word}"): reached node '${curr.char}' with EOW = true → return true!`
            : `search("${operation.word}"): prefix path exists, but EOW = false (prefix only) → return false.`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: { type: isWord ? 'found' : 'complete', valueNorm: isWord ? 1 : 0.3 },
        });
      }
    } else if (operation.op === 'startsWith') {
      let curr: TrieNode = root;
      const edgeStates: Record<string, SemanticVizState> = {};
      let missing = false;

      for (let i = 0; i < operation.prefix.length; i++) {
        const ch = operation.prefix[i] ?? '';
        comparisons++;
        const next: TrieNode | undefined = curr.children.get(ch);
        if (!next) {
          steps.push({
            id: stepId++,
            payload: buildTriePayload(
              root,
              { [curr.id]: 'swap' },
              edgeStates,
              [],
              `Autocomplete Matches for "${operation.prefix}"`,
              { prefix: operation.prefix, matches: 0 }
            ),
            highlights: { [curr.id]: 'swap' },
            activeLines: [18],
            explanation: `startsWith("${operation.prefix}"): missing edge '${ch}' — no autocomplete suggestions.`,
            metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          });
          missing = true;
          break;
        }
        edgeStates[`${curr.id}->${next.id}`] = 'pivot';
        curr = next;
      }

      if (!missing && curr) {
        const subtreeIds = new Set<string>();
        const suggestions = collectSubtreeWords(curr, operation.prefix, subtreeIds);
        const nodeStates: Record<string, SemanticVizState> = {};
        for (const id of subtreeIds) {
          nodeStates[id] = 'active';
        }
        nodeStates[curr.id] = 'pivot';

        steps.push({
          id: stepId++,
          payload: buildTriePayload(
            root,
            nodeStates,
            edgeStates,
            suggestions,
            `Autocomplete Words for Prefix "${operation.prefix}"`,
            { prefix: operation.prefix, suggestions: suggestions.length }
          ),
          highlights: nodeStates,
          activeLines: [19],
          explanation: `startsWith("${operation.prefix}"): traversed prefix to subtree root; collected ${suggestions.length} word${suggestions.length === 1 ? '' : 's'} [${suggestions.join(', ')}].`,
          metrics: createMetricSnapshot({ comparisons, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.9 },
        });
      }
    } else if (operation.op === 'clear') {
      root = { id: 'root', char: '∅', isEndOfWord: false, children: new Map() };
      steps.push({
        id: stepId++,
        payload: buildTriePayload(root, {}, {}, undefined, undefined, { words: 0, nodes: 1 }),
        highlights: {},
        activeLines: [2],
        explanation: 'clear(): reset Trie back to empty root "∅".',
        metrics: createMetricSnapshot({ comparisons, steps: stepId }),
      });
    }
  }

  return steps;
}

export const trieDefinition: AlgorithmDefinition<TrieInput, GraphTreePayload> = {
  id: 'D09',
  slug: 'trie',
  name: 'Trie (Prefix Tree)',
  category: 'data-structures',
  subcategory: 'Trees & Priority Queues',
  source: 'added',
  stageType: 'graph-tree',
  summary:
    'Multi-way character tree supporting O(L) insert, exact search, and prefix-matching traversal.',
  complexity: {
    timeBest: 'O(L)',
    timeAverage: 'O(L)',
    timeWorst: 'O(L)',
    space: 'O(Σ · N)',
  },
  code: TRIE_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'autocomplete-dict',
      label: 'Autocomplete & EOW Distinction',
      description:
        'Inserts "cat", "car", "card", "dog"; contrasts search("ca")=false vs startsWith("ca").',
      data: DEFAULT_INPUT,
    },
    {
      id: 'shared-prefix',
      label: 'Prefix Compression ("app*")',
      description: 'Shows heavy node reuse across "apple", "app", "apply", and "apt".',
      data: {
        operations: [
          { op: 'insert', word: 'apple' },
          { op: 'insert', word: 'app' },
          { op: 'insert', word: 'apply' },
          { op: 'insert', word: 'apt' },
          { op: 'startsWith', prefix: 'app' },
        ],
      },
    },
    {
      id: 'code-family',
      label: 'Prefix Miss vs Exact Word',
      description: 'Contrasts partial prefix "cod" with complete words "code" and "coder".',
      data: {
        operations: [
          { op: 'insert', word: 'code' },
          { op: 'insert', word: 'coder' },
          { op: 'search', word: 'cod' },
          { op: 'search', word: 'code' },
          { op: 'search', word: 'coding' },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts with root ∅ for live word insertion and prefix queries.',
      data: { operations: [] },
    },
  ],
  parseCustomInput: parseTrieCustomInput,
  createRandomInput: (): TrieInput => {
    const bank = ['tea', 'ted', 'ten', 'to', 'inn', 'in', 'ant', 'and'];
    const picked = bank.sort(() => Math.random() - 0.5).slice(0, 4);
    const ops: TrieOperation[] = picked.map((word) => ({ op: 'insert', word }));
    const first = picked[0] ?? 'te';
    ops.push({ op: 'startsWith', prefix: first.slice(0, Math.min(2, first.length)) });
    return { operations: ops };
  },
  interactiveOps: [
    {
      id: 'insert',
      label: 'insert(word)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'word (e.g. cape)',
      defaultValue: 'cape',
      apply: (current, rawValue) => {
        const word = sanitizeWord(rawValue);
        if (!word) return null;
        return { operations: [...current.operations, { op: 'insert', word }] };
      },
    },
    {
      id: 'search',
      label: 'search(word)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const word = sanitizeWord(rawValue);
        if (!word) return null;
        return { operations: [...current.operations, { op: 'search', word }] };
      },
    },
    {
      id: 'startsWith',
      label: 'startsWith(prefix)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const prefix = sanitizeWord(rawValue);
        if (!prefix) return null;
        return { operations: [...current.operations, { op: 'startsWith', prefix }] };
      },
    },
    {
      id: 'clear',
      label: 'clear()',
      variant: 'destructive',
      apply: (current) => ({ operations: [...current.operations, { op: 'clear' }] }),
    },
  ],
  generateSteps: generateTrieSteps,
};
