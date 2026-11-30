import { createMetricSnapshot } from '@/algorithms/registry';
import type {
  AlgorithmDefinition,
  HashBucketEntry,
  HashBucketPayload,
  HashBucketSlot,
  SemanticVizState,
  VisualizationStep,
} from '@/types/visualization';

export type HashTableOperation =
  | { op: 'put'; key: string; value: number | string }
  | { op: 'get'; key: string }
  | { op: 'remove'; key: string }
  | { op: 'clear' };

export interface HashTableInput {
  bucketCount: number;
  operations: readonly HashTableOperation[];
}

const HASH_TABLE_CODE = [
  'class HashTable {',
  '  constructor(size = 7) { this.buckets = Array.from({ length: size }, () => []); }',
  '  hash(key) {',
  '    let h = 0;',
  '    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % this.buckets.length;',
  '    return h;',
  '  }',
  '  put(key, val) {',
  '    const bucket = this.buckets[this.hash(key)];',
  '    const existing = bucket.find((entry) => entry.key === key);',
  '    if (existing) existing.val = val; else bucket.push({ key, val });',
  '  }',
  '  get(key) {',
  '    const bucket = this.buckets[this.hash(key)];',
  '    return bucket.find((entry) => entry.key === key)?.val ?? null;',
  '  }',
  '  remove(key) {',
  '    const bucket = this.buckets[this.hash(key)];',
  '    const idx = bucket.findIndex((entry) => entry.key === key);',
  '    if (idx !== -1) { bucket.splice(idx, 1); return true; } return false;',
  '  }',
  '}',
].join('\n');

const DEFAULT_INPUT: HashTableInput = {
  bucketCount: 7,
  operations: [
    { op: 'put', key: 'cat', value: 10 },
    { op: 'put', key: 'dog', value: 25 },
    { op: 'put', key: 'cab', value: 40 }, // collides with dog in bucket 6
    { op: 'put', key: 'cap', value: 55 }, // chains further in bucket 6
    { op: 'get', key: 'cap' },
    { op: 'remove', key: 'cab' },
  ],
};

function computeHash(key: string, bucketCount: number): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) % bucketCount;
  }
  return h;
}

function parseKeyAndValue(raw: string): { key: string; value: number | string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes(':')) {
    const [kRaw, vRaw] = trimmed.split(':').map((p) => p.trim());
    if (!kRaw || !vRaw) return null;
    const num = Number(vRaw);
    return { key: kRaw.slice(0, 12), value: Number.isFinite(num) ? num : vRaw.slice(0, 12) };
  }
  return { key: trimmed.slice(0, 12), value: trimmed.length * 10 };
}

export function parseHashTableCustomInput(raw: string): HashTableInput | null {
  const tokens = raw
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 20) {
    return null;
  }

  const operations: HashTableOperation[] = [];
  for (const token of tokens) {
    const putMatch = /^(?:put|set)\s*\(?\s*([^)\s]+)\s*\)?$/i.exec(token);
    if (putMatch?.[1]) {
      const kv = parseKeyAndValue(putMatch[1]);
      if (!kv) return null;
      operations.push({ op: 'put', key: kv.key, value: kv.value });
      continue;
    }

    const getMatch = /^(?:get|search|find)\s*\(?\s*([^)\s:]+)\s*\)?$/i.exec(token);
    if (getMatch?.[1]) {
      operations.push({ op: 'get', key: getMatch[1].slice(0, 12) });
      continue;
    }

    const remMatch = /^(?:remove|delete|del)\s*\(?\s*([^)\s:]+)\s*\)?$/i.exec(token);
    if (remMatch?.[1]) {
      operations.push({ op: 'remove', key: remMatch[1].slice(0, 12) });
      continue;
    }

    if (token.toLowerCase().replace(/[()]/g, '') === 'clear') {
      operations.push({ op: 'clear' });
      continue;
    }

    const kv = parseKeyAndValue(token);
    if (!kv) return null;
    operations.push({ op: 'put', key: kv.key, value: kv.value });
  }

  return { bucketCount: 7, operations };
}

export function generateHashTableSteps(
  input: HashTableInput
): readonly VisualizationStep<HashBucketPayload>[] {
  const bucketCount = Math.max(3, Math.min(11, input.bucketCount));
  const steps: VisualizationStep<HashBucketPayload>[] = [];
  const table: { key: string; value: number | string }[][] = Array.from(
    { length: bucketCount },
    () => []
  );

  let comparisons = 0;
  let arrayAccesses = 0;
  let stepId = 0;

  const buildBucketsSnapshot = (
    activeBucket?: number,
    entryOverrides: Record<string, SemanticVizState> = {},
    hashFormula?: string
  ): HashBucketPayload => {
    const buckets: HashBucketSlot[] = table.map((chain, index) => ({
      index,
      entries: chain.map(
        (entry): HashBucketEntry => ({
          key: entry.key,
          value: entry.value,
          state: entryOverrides[entry.key] ?? 'default',
        })
      ),
    }));
    return {
      kind: 'hash-bucket',
      bucketCount,
      ...(hashFormula ? { hashFormula } : {}),
      ...(activeBucket !== undefined ? { activeBucket } : {}),
      buckets,
    };
  };

  steps.push({
    id: stepId++,
    payload: buildBucketsSnapshot(undefined, {}, `hash(k) mod ${bucketCount}`),
    highlights: {},
    activeLines: [1, 2],
    explanation: `Allocate ${bucketCount} empty bucket chains with polynomial hash mod ${bucketCount}.`,
    metrics: createMetricSnapshot({ steps: stepId }),
  });

  for (const operation of input.operations) {
    if (operation.op === 'put') {
      const bucketIdx = computeHash(operation.key, bucketCount);
      const formula = `hash("${operation.key}") = ${bucketIdx}`;
      const bucket = table[bucketIdx] ?? [];
      arrayAccesses++;

      steps.push({
        id: stepId++,
        payload: buildBucketsSnapshot(bucketIdx, {}, formula),
        highlights: {},
        activeLines: [3, 5, 8, 9],
        explanation: `${formula} → route put("${operation.key}", ${String(operation.value)}) to bucket [${bucketIdx}] (current chain length: ${bucket.length}).`,
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        soundEvent: { type: 'compare', valueNorm: bucketIdx / bucketCount },
      });

      let updated = false;
      for (let i = 0; i < bucket.length; i++) {
        comparisons++;
        arrayAccesses++;
        const entry = bucket[i];
        if (!entry) continue;
        if (entry.key === operation.key) {
          entry.value = operation.value;
          updated = true;
          steps.push({
            id: stepId++,
            payload: buildBucketsSnapshot(bucketIdx, { [entry.key]: 'found' }, formula),
            highlights: { [entry.key]: 'found' },
            activeLines: [10, 11],
            explanation: `Key "${operation.key}" already exists in bucket [${bucketIdx}] chain — overwrite value → ${String(operation.value)}.`,
            metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
            soundEvent: { type: 'found', valueNorm: bucketIdx / bucketCount },
          });
          break;
        }
      }

      if (!updated) {
        const hadCollision = bucket.length > 0;
        bucket.push({ key: operation.key, value: operation.value });
        steps.push({
          id: stepId++,
          payload: buildBucketsSnapshot(
            bucketIdx,
            { [operation.key]: hadCollision ? 'compare' : 'found' },
            formula
          ),
          highlights: { [operation.key]: hadCollision ? 'compare' : 'found' },
          activeLines: [11],
          explanation: hadCollision
            ? `Collision in bucket [${bucketIdx}]! Append ["${operation.key}" → ${String(operation.value)}] to separate chain (length ${bucket.length}).`
            : `Bucket [${bucketIdx}] empty — insert ["${operation.key}" → ${String(operation.value)}] as chain head.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: hadCollision ? 'swap' : 'found',
            valueNorm: (bucketIdx + 1) / bucketCount,
          },
        });
      }
    } else if (operation.op === 'get') {
      const bucketIdx = computeHash(operation.key, bucketCount);
      const formula = `hash("${operation.key}") = ${bucketIdx}`;
      const bucket = table[bucketIdx] ?? [];
      arrayAccesses++;

      let foundVal: number | string | undefined;
      for (let i = 0; i < bucket.length; i++) {
        comparisons++;
        arrayAccesses++;
        const entry = bucket[i];
        if (!entry) continue;
        const matched = entry.key === operation.key;
        steps.push({
          id: stepId++,
          payload: buildBucketsSnapshot(
            bucketIdx,
            { [entry.key]: matched ? 'found' : 'compare' },
            formula
          ),
          highlights: { [entry.key]: matched ? 'found' : 'compare' },
          activeLines: [13, 14, 15],
          explanation: matched
            ? `get("${operation.key}") in bucket [${bucketIdx}] step ${i + 1}: matched "${entry.key}" → return ${String(entry.value)}!`
            : `get("${operation.key}") in bucket [${bucketIdx}] step ${i + 1}: "${entry.key}" !== "${operation.key}", follow chain next.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: {
            type: matched ? 'found' : 'compare',
            valueNorm: (bucketIdx + 1) / bucketCount,
          },
        });
        if (matched) {
          foundVal = entry.value;
          break;
        }
      }

      if (foundVal === undefined) {
        steps.push({
          id: stepId++,
          payload: buildBucketsSnapshot(bucketIdx, {}, `${formula} → null`),
          highlights: {},
          activeLines: [15],
          explanation: `get("${operation.key}"): bucket [${bucketIdx}] chain exhausted — return null.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      }
    } else if (operation.op === 'remove') {
      const bucketIdx = computeHash(operation.key, bucketCount);
      const formula = `hash("${operation.key}") = ${bucketIdx}`;
      const bucket = table[bucketIdx] ?? [];
      arrayAccesses++;

      const idx = bucket.findIndex((e) => {
        comparisons++;
        return e.key === operation.key;
      });

      if (idx !== -1) {
        steps.push({
          id: stepId++,
          payload: buildBucketsSnapshot(bucketIdx, { [operation.key]: 'swap' }, formula),
          highlights: { [operation.key]: 'swap' },
          activeLines: [18, 19],
          explanation: `remove("${operation.key}"): locate key at chain index ${idx} inside bucket [${bucketIdx}].`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
          soundEvent: { type: 'swap', valueNorm: 0.45 },
        });
        bucket.splice(idx, 1);
        steps.push({
          id: stepId++,
          payload: buildBucketsSnapshot(bucketIdx, {}, formula),
          highlights: {},
          activeLines: [20],
          explanation: `Unlinked "${operation.key}" from bucket [${bucketIdx}]; chain length now ${bucket.length}.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      } else {
        steps.push({
          id: stepId++,
          payload: buildBucketsSnapshot(bucketIdx, {}, `${formula} → false`),
          highlights: {},
          activeLines: [20],
          explanation: `remove("${operation.key}"): key absent from bucket [${bucketIdx}] — return false.`,
          metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
        });
      }
    } else if (operation.op === 'clear') {
      for (const bucket of table) {
        bucket.length = 0;
      }
      steps.push({
        id: stepId++,
        payload: buildBucketsSnapshot(undefined, {}, 'cleared'),
        highlights: {},
        activeLines: [2],
        explanation: 'clear(): emptied all bucket chains (load factor α = 0.00).',
        metrics: createMetricSnapshot({ comparisons, arrayAccesses, steps: stepId }),
      });
    }
  }

  return steps;
}

export const hashTableDefinition: AlgorithmDefinition<HashTableInput, HashBucketPayload> = {
  id: 'D08',
  slug: 'hash-table',
  name: 'Hash Table (Chaining)',
  category: 'data-structures',
  subcategory: 'Hashing & Sets',
  source: 'added',
  stageType: 'hash-bucket',
  summary:
    'Maps string keys via modular hashing into bucket slots with linked overflow chains and load factor tracking.',
  complexity: {
    timeBest: 'O(1)',
    timeAverage: 'O(1)',
    timeWorst: 'O(n)',
    space: 'O(n + M)',
  },
  code: HASH_TABLE_CODE,
  defaultInput: DEFAULT_INPUT,
  presets: [
    {
      id: 'collision-chain',
      label: 'Bucket 6 Collision Chain',
      description:
        'Keys "dog", "cab", and "cap" all hash to bucket [6] mod 7, demonstrating chaining lookup & remove.',
      data: DEFAULT_INPUT,
    },
    {
      id: 'high-load-factor',
      label: 'High Load Factor (α > 0.75)',
      description: 'Inserts 7 keys into 7 buckets to trigger load-factor threshold warning.',
      data: {
        bucketCount: 7,
        operations: [
          { op: 'put', key: 'alpha', value: 1 },
          { op: 'put', key: 'beta', value: 2 },
          { op: 'put', key: 'gamma', value: 3 },
          { op: 'put', key: 'delta', value: 4 },
          { op: 'put', key: 'eps', value: 5 },
          { op: 'put', key: 'zeta', value: 6 },
          { op: 'put', key: 'eta', value: 7 },
        ],
      },
    },
    {
      id: 'overwrite-and-miss',
      label: 'Key Overwrite & Missing Get',
      description: 'Demonstrates in-place value update for duplicate keys and null miss behavior.',
      data: {
        bucketCount: 7,
        operations: [
          { op: 'put', key: 'cat', value: 10 },
          { op: 'put', key: 'cat', value: 99 },
          { op: 'get', key: 'cat' },
          { op: 'get', key: 'missing' },
        ],
      },
    },
    {
      id: 'sandbox',
      label: 'Empty Interactive Sandbox',
      description: 'Starts with 7 empty buckets for live put/get/remove key-value exploration.',
      data: { bucketCount: 7, operations: [] },
    },
  ],
  parseCustomInput: parseHashTableCustomInput,
  createRandomInput: (): HashTableInput => {
    const keys = ['red', 'sky', 'fox', 'oak', 'gem', 'arc', 'zen', 'cup'];
    const picked = keys.sort(() => Math.random() - 0.5).slice(0, 5);
    const ops: HashTableOperation[] = picked.map((key) => ({
      op: 'put',
      key,
      value: Math.floor(Math.random() * 90) + 10,
    }));
    ops.push({ op: 'get', key: picked[2] ?? 'fox' });
    return { bucketCount: 7, operations: ops };
  },
  interactiveOps: [
    {
      id: 'put',
      label: 'put(k:v)',
      variant: 'primary',
      requiresValue: true,
      valuePlaceholder: 'key:val or key (e.g. cai:77)',
      defaultValue: 'cai:77',
      apply: (current, rawValue) => {
        const kv = parseKeyAndValue(rawValue);
        if (!kv) return null;
        return {
          ...current,
          operations: [...current.operations, { op: 'put', key: kv.key, value: kv.value }],
        };
      },
    },
    {
      id: 'get',
      label: 'get(k)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const kv = parseKeyAndValue(rawValue);
        if (!kv) return null;
        return {
          ...current,
          operations: [...current.operations, { op: 'get', key: kv.key }],
        };
      },
    },
    {
      id: 'remove',
      label: 'remove(k)',
      variant: 'outline',
      requiresValue: true,
      apply: (current, rawValue) => {
        const kv = parseKeyAndValue(rawValue);
        if (!kv) return null;
        return {
          ...current,
          operations: [...current.operations, { op: 'remove', key: kv.key }],
        };
      },
    },
    {
      id: 'clear',
      label: 'clear()',
      variant: 'destructive',
      apply: (current) => ({
        ...current,
        operations: [...current.operations, { op: 'clear' }],
      }),
    },
  ],
  generateSteps: generateHashTableSteps,
};
