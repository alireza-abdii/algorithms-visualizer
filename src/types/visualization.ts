export type SemanticVizState =
  | 'default'
  | 'active'
  | 'compare'
  | 'swap'
  | 'pivot'
  | 'found'
  | 'sorted'
  | 'eliminated';

export type CurriculumTrackId = 'foundations' | 'domains' | 'paradigms';

export type AlgorithmCategoryId =
  | 'data-structures'
  | 'sorting'
  | 'searching'
  | 'arrays-hashing'
  | 'strings'
  | 'graphs'
  | 'dynamic-programming'
  | 'greedy'
  | 'divide-and-conquer'
  | 'math-backtracking';

export type AlgorithmParadigm =
  | 'Data Structure'
  | 'Comparison / Scan'
  | 'Interval Probe'
  | 'Two-Pointers'
  | 'Sliding Window'
  | 'Hashing & Sets'
  | 'String Automata'
  | 'Graph Traversal'
  | 'Shortest Path / MST'
  | 'Dynamic Programming'
  | 'Greedy'
  | 'Divide & Conquer'
  | 'Backtracking & Math';

export type AlgorithmSourceOrigin = 'repo' | 'added';

export type VisualizerStageType =
  | 'array-bars'
  | 'memory-cells'
  | 'string-pattern'
  | 'linear-structure'
  | 'graph-tree'
  | 'matrix-grid'
  | 'call-stack'
  | 'interval-timeline'
  | 'bandit'
  | 'geometry-plane'
  | 'pathfinding-grid'
  | 'hash-bucket'
  | 'chessboard';

export interface StepMetrics {
  comparisons: number;
  swaps: number;
  arrayAccesses: number;
  steps: number;
  recursionDepth: number;
}

export interface PointerMarker {
  id: string;
  label: string;
  index: number;
  tone?: SemanticVizState;
}

export interface SoundEvent {
  type: 'compare' | 'swap' | 'found' | 'complete';
  valueNorm: number;
}

export interface ArrayBarPayload {
  kind: 'array-bars';
  values: readonly number[];
  labels?: readonly string[];
  pivotValue?: number;
  auxiliaryValues?: readonly number[];
  auxiliaryLabel?: string;
  buckets?: readonly { label: string; items: readonly (number | string)[] }[];
  gap?: number;
}

export interface MemoryCellPayload {
  kind: 'memory-cells';
  cells: readonly (number | string)[];
  target?: number | string;
  windowRange?: readonly [number, number];
  secondaryCells?: readonly (number | string)[];
  secondaryLabel?: string;
  annotations?: Record<string, string | number>;
}

export interface StringPatternPayload {
  kind: 'string-pattern';
  text: string;
  pattern: string;
  offset: number;
  auxiliaryArray?: readonly number[];
  auxiliaryLabel?: string;
  matchIndices?: readonly number[];
  zBox?: readonly [number, number];
  hashInfo?: {
    patternHash: number;
    windowHash: number;
    modulus: number;
  };
}

export interface LinearStructureItem {
  id: string;
  value: number | string;
  state?: SemanticVizState;
  nextLabel?: string;
  prevLabel?: string;
}

export interface LinearStructurePayload {
  kind: 'linear-structure';
  structure: 'stack' | 'queue' | 'singly-linked-list' | 'doubly-linked-list';
  items: readonly LinearStructureItem[];
  headLabel?: string;
  tailLabel?: string;
  operationResult?: string;
}

export interface GraphNodeItem {
  id: string;
  label: string;
  x: number;
  y: number;
  badge?: string | number;
  state?: SemanticVizState;
}

export interface GraphEdgeItem {
  id: string;
  from: string;
  to: string;
  weight?: number | string;
  label?: string;
  state?: SemanticVizState;
}

export interface GraphTreePayload {
  kind: 'graph-tree';
  nodes: readonly GraphNodeItem[];
  edges: readonly GraphEdgeItem[];
  directed?: boolean;
  weighted?: boolean;
  backingArray?: readonly (number | string)[];
  auxiliaryQueueOrStack?: readonly string[];
  auxiliaryLabel?: string;
  distanceTable?: Record<string, number | string>;
}

export interface MatrixTableItem {
  id: string;
  label: string;
  rowHeaders?: readonly string[];
  colHeaders?: readonly string[];
  cells: readonly (readonly (number | string)[])[];
  cellStates?: Record<string, SemanticVizState>;
  arrows?: Record<string, 'diag' | 'up' | 'left'>;
}

export interface MatrixGridPayload {
  kind: 'matrix-grid';
  tables: readonly MatrixTableItem[];
  summary?: Record<string, string | number>;
}

export interface CallStackFrame {
  id: string;
  call: string;
  args: string;
  returnValue?: string;
  state: SemanticVizState;
  depth: number;
}

export interface CallStackPayload {
  kind: 'call-stack';
  frames: readonly CallStackFrame[];
  memoTable?: Record<string, number | string>;
  outputSummary?: string;
}

export interface IntervalItem {
  id: string;
  label: string;
  start: number;
  end: number;
  state: SemanticVizState;
}

export interface IntervalTimelinePayload {
  kind: 'interval-timeline';
  intervals: readonly IntervalItem[];
  sweepTime?: number;
}

export interface BanditArmState {
  id: number;
  trueProb: number;
  estimatedValue: number;
  pullCount: number;
}

export interface BanditPayload {
  kind: 'bandit';
  epsilon: number;
  trial: number;
  mode: 'explore' | 'exploit';
  selectedArm: number;
  reward: number;
  arms: readonly BanditArmState[];
}

export interface GeometryPoint {
  id: string;
  x: number;
  y: number;
  state?: SemanticVizState;
}

export interface GeometryPlanePayload {
  kind: 'geometry-plane';
  points: readonly GeometryPoint[];
  splitX?: number;
  stripWidth?: number;
  activePair?: readonly [string, string];
  bestPair?: readonly [string, string];
  minDistance?: number;
}

export interface PathfindingCell {
  row: number;
  col: number;
  wall?: boolean;
  g?: number;
  h?: number;
  f?: number;
  state: SemanticVizState;
}

export interface PathfindingGridPayload {
  kind: 'pathfinding-grid';
  rows: number;
  cols: number;
  cells: readonly PathfindingCell[];
}

export interface HashBucketEntry {
  key: string;
  value: string | number;
  state?: SemanticVizState;
}

export interface HashBucketSlot {
  index: number;
  entries: readonly HashBucketEntry[];
}

export interface HashBucketPayload {
  kind: 'hash-bucket';
  bucketCount: number;
  hashFormula?: string;
  activeBucket?: number;
  buckets: readonly HashBucketSlot[];
}

export interface ChessQueen {
  row: number;
  col: number;
  state: SemanticVizState;
}

export interface ChessboardPayload {
  kind: 'chessboard';
  size: number;
  queens: readonly ChessQueen[];
  attackedCells?: readonly string[];
}

export type StagePayload =
  | ArrayBarPayload
  | MemoryCellPayload
  | StringPatternPayload
  | LinearStructurePayload
  | GraphTreePayload
  | MatrixGridPayload
  | CallStackPayload
  | IntervalTimelinePayload
  | BanditPayload
  | GeometryPlanePayload
  | PathfindingGridPayload
  | HashBucketPayload
  | ChessboardPayload;

export interface VisualizationStep<TPayload extends StagePayload = StagePayload> {
  id: number;
  payload: TPayload;
  highlights: Record<string | number, SemanticVizState>;
  pointers?: readonly PointerMarker[];
  activeLines: readonly number[];
  explanation: string;
  metrics: StepMetrics;
  soundEvent?: SoundEvent;
}

export interface AlgorithmComplexity {
  timeBest: string;
  timeAverage: string;
  timeWorst: string;
  space: string;
}

export interface InputPreset<TInput = unknown> {
  id: string;
  label: string;
  description?: string;
  data: TInput;
}

export interface InteractiveOpSpec<TInput = unknown> {
  id: string;
  label: string;
  variant?: 'primary' | 'outline' | 'destructive';
  requiresValue?: boolean;
  valuePlaceholder?: string;
  defaultValue?: string;
  apply: (current: TInput, rawValue: string) => TInput | null;
}

export interface AlgorithmDefinition<
  TInput = unknown,
  TPayload extends StagePayload = StagePayload,
> {
  id: string;
  slug: string;
  name: string;
  category: AlgorithmCategoryId;
  subcategory: string;
  paradigm?: AlgorithmParadigm;
  source: AlgorithmSourceOrigin;
  repoPath?: string;
  stageType: VisualizerStageType;
  summary: string;
  complexity: AlgorithmComplexity;
  code: string;
  defaultInput: TInput;
  presets: readonly InputPreset<TInput>[];
  generateSteps: (input: TInput) => readonly VisualizationStep<TPayload>[];
  parseCustomInput?: (raw: string) => TInput | null;
  createRandomInput?: () => TInput;
  interactiveOps?: readonly InteractiveOpSpec<TInput>[];
}

export interface CategoryMeta {
  id: AlgorithmCategoryId;
  track: CurriculumTrackId;
  trackLabel: string;
  title: string;
  shortTitle: string;
  description: string;
  primaryStages: string;
}
