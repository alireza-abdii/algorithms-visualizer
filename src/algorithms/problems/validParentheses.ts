import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  InputPreset,
  LinearStructureItem,
  LinearStructurePayload,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

const VALID_PARENTHESES_CODE = [
  'const isValidParentheses = (str) => {',
  '  const pairs = { ")": "(", "]": "[", "}": "{" };',
  '  const stack = [];',
  '  for (const ch of str) {',
  '    if (ch === "(" || ch === "[" || ch === "{") {',
  '      stack.push(ch);',
  '    } else if (pairs[ch]) {',
  '      if (stack.length === 0 || stack.pop() !== pairs[ch]) return false;',
  '    }',
  '  }',
  '  return stack.length === 0;',
  '};',
].join('\n');

const PRESETS: readonly InputPreset<string>[] = [
  {
    id: 'nested-balanced',
    label: 'Balanced Nested ("{[()]}[]" → true)',
    description: 'Demonstrates full LIFO nesting push/pop matching to an empty stack.',
    data: '{[()]}[]',
  },
  {
    id: 'sequential-pairs',
    label: 'Sequential Types ("()[]{}" → true)',
    description: 'Alternates pushing and popping across round, square, and curly brackets.',
    data: '()[]{}',
  },
  {
    id: 'crossed-mismatch',
    label: 'Crossed Mismatch ("([)]" → false)',
    description: 'Detects LIFO order violation when ")" arrives while "[" sits on top.',
    data: '([)]',
  },
  {
    id: 'unclosed-opener',
    label: 'Unclosed Opener ("(([]" → false)',
    description: 'Reaches end of string with two "(" openers still left inside the stack.',
    data: '(([]',
  },
  {
    id: 'empty-stack-closer',
    label: 'Unexpected Closer (")(" → false)',
    description: 'Immediately rejects ")" when the stack chamber is empty.',
    data: ')(',
  },
];

const OPENERS = new Set(['(', '[', '{']);
const MATCH_OPEN: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
};

export function parseValidParenthesesInput(raw: string): string | null {
  const cleaned = raw.replace(/\s+/g, '');
  if (cleaned.length < 1 || cleaned.length > 24) {
    return null;
  }
  for (const ch of cleaned) {
    if (!OPENERS.has(ch) && !MATCH_OPEN[ch]) {
      return null;
    }
  }
  return cleaned;
}

export function createRandomParenthesesInput(): string {
  const validPool = ['({[]})', '[({})]', '(()[])', '{[]()}', '([{}])'];
  const invalidPool = ['([)]', '{{[}]', '(([])', '[]{)(}'];
  return Math.random() < 0.65
    ? validPool[Math.floor(Math.random() * validPool.length)]!
    : invalidPool[Math.floor(Math.random() * invalidPool.length)]!;
}

interface StackToken {
  id: string;
  char: string;
  index: number;
}

function toStackItems(
  stack: readonly StackToken[],
  topState?: SemanticVizState
): LinearStructureItem[] {
  return stack.map((tok, idx) => ({
    id: tok.id,
    value: `${tok.char}  (pos ${tok.index})`,
    state: idx === stack.length - 1 && topState ? topState : 'default',
  }));
}

export function generateValidParenthesesSteps(
  input: string
): readonly VisualizationStep<LinearStructurePayload>[] {
  const tokens = input.split('');
  const n = tokens.length;
  const stack: StackToken[] = [];
  const steps: VisualizationStep<LinearStructurePayload>[] = [];

  let comparisons = 0;
  let swaps = 0; // pushes + pops
  let arrayAccesses = 0;
  let stepId = 0;
  let matchedPairs = 0;
  let failed = false;

  steps.push({
    id: stepId++,
    payload: {
      kind: 'linear-structure',
      structure: 'stack',
      items: [],
      headLabel: `Input: "${input}"`,
      tailLabel: 'Matched: 0 pairs',
    },
    highlights: {},
    activeLines: [2, 3],
    explanation: `Initialize empty LIFO bracket stack for expression "${input}" (${n} tokens).`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (let i = 0; i < n; i++) {
    const ch = tokens[i]!;
    const remaining = tokens.slice(i + 1).join('') || '∅';
    arrayAccesses++;

    if (OPENERS.has(ch)) {
      stack.push({ id: `tok-${i}`, char: ch, index: i });
      swaps++;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'stack',
          items: toStackItems(stack, 'active'),
          headLabel: `Token [${i}] = '${ch}' (Opener)`,
          tailLabel: `Remaining: "${remaining}"`,
          operationResult: `push('${ch}')`,
        },
        highlights: {},
        activeLines: [5, 6],
        explanation: `Token [${i}] is opening bracket '${ch}' → push onto stack (depth = ${stack.length}).`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'swap', valueNorm: Math.min(1, stack.length / 6) },
      });
    } else if (MATCH_OPEN[ch]) {
      const expectedOpen = MATCH_OPEN[ch]!;
      comparisons++;

      if (stack.length === 0) {
        failed = true;
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'stack',
            items: [],
            headLabel: `Token [${i}] = '${ch}' (Closer)`,
            tailLabel: `Remaining: "${remaining}"`,
            operationResult: `INVALID · Stack Underflow`,
          },
          highlights: {},
          activeLines: [7, 8],
          explanation: `Token [${i}] is closing '${ch}', expected '${expectedOpen}', but stack is empty! Return false.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.25 },
        });
        break;
      }

      const topTok = stack[stack.length - 1]!;
      if (topTok.char !== expectedOpen) {
        failed = true;
        steps.push({
          id: stepId++,
          payload: {
            kind: 'linear-structure',
            structure: 'stack',
            items: toStackItems(stack, 'swap'),
            headLabel: `Token [${i}] = '${ch}' vs Top '${topTok.char}'`,
            tailLabel: `Remaining: "${remaining}"`,
            operationResult: `INVALID · Expected '${expectedOpen}', got '${topTok.char}'`,
          },
          highlights: {},
          activeLines: [8],
          explanation: `Mismatch at [${i}]! Closer '${ch}' requires '${expectedOpen}', but top of stack is '${topTok.char}' (from pos ${topTok.index}). Return false.`,
          metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'complete', valueNorm: 0.25 },
        });
        break;
      }

      // Highlight matched pair before popping
      matchedPairs++;
      steps.push({
        id: stepId++,
        payload: {
          kind: 'linear-structure',
          structure: 'stack',
          items: toStackItems(stack, 'found'),
          headLabel: `Match: '${topTok.char}' (@${topTok.index}) ↔ '${ch}' (@${i})`,
          tailLabel: `Matched Pairs: ${matchedPairs}`,
          operationResult: `pop('${topTok.char}')`,
        },
        highlights: {},
        activeLines: [7, 8],
        explanation: `Token [${i}] '${ch}' matches top opener '${topTok.char}' (from pos ${topTok.index}) → pop frame!`,
        metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'found', valueNorm: (i + 1) / Math.max(1, n) },
      });

      stack.pop();
      swaps++;
    }
  }

  if (!failed) {
    const balanced = stack.length === 0;
    steps.push({
      id: stepId++,
      payload: {
        kind: 'linear-structure',
        structure: 'stack',
        items: toStackItems(stack, balanced ? undefined : 'compare'),
        headLabel: `Expression "${input}"`,
        tailLabel: `Remaining Stack: ${stack.length}`,
        operationResult: balanced
          ? `VALID (0 unclosed · ${matchedPairs} pairs)`
          : `INVALID (${stack.length} unclosed opener(s))`,
      },
      highlights: {},
      activeLines: [11],
      explanation: balanced
        ? `Complete! Stack is empty after scanning all ${n} tokens (${matchedPairs} balanced pairs) → returns true.`
        : `Complete! End of expression reached with ${stack.length} unclosed bracket(s) remaining on stack → returns false.`,
      metrics: createMetricSnapshot({ comparisons, swaps, arrayAccesses, steps: stepId }),
      soundEvent: { type: 'complete', valueNorm: balanced ? 1 : 0.35 },
    });
  }

  return steps;
}

export const validParenthesesDefinition: AlgorithmDefinition<string, LinearStructurePayload> = {
  id: 'P36',
  slug: 'valid-parentheses',
  name: 'Valid Parentheses (Stack Matching)',
  category: 'arrays-hashing',
  subcategory: 'Hashing, Windows & Two-Pointers',
  paradigm: 'Data Structure',
  source: 'added',
  stageType: 'linear-structure',
  summary:
    'Pushes opening brackets onto a LIFO stack and pops to validate matching closing pairs.',
  complexity: {
    timeBest: 'O(n)',
    timeAverage: 'O(n)',
    timeWorst: 'O(n)',
    space: 'O(n)',
  },
  code: VALID_PARENTHESES_CODE,
  defaultInput: '{[()]}[]',
  presets: PRESETS,
  parseCustomInput: parseValidParenthesesInput,
  createRandomInput: createRandomParenthesesInput,
  generateSteps: generateValidParenthesesSteps,
};
