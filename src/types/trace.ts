export type LanguageId = 'cpp' | 'python' | 'java' | 'javascript';

export type SemanticState =
  | 'default'
  | 'compare'
  | 'swap'
  | 'done'
  | 'pivot'
  | 'conflict'
  | 'eliminated';

export type SemanticTag =
  | 'init'
  | 'compare'
  | 'swap'
  | 'write'
  | 'rehash'
  | 'rotate'
  | 'dp_fill'
  | 'prune'
  | 'found'
  | 'push'
  | 'pop'
  | 'step'
  | 'warning'
  | 'complete';

export interface WatchVar {
  name: string;
  value: string;
  prevValue?: string;
  changed?: boolean;
  type?: string;
}

export interface StackFrame {
  id: string;
  fnName: string;
  args: string;
  locals: WatchVar[];
  line?: number;
  status: 'running' | 'waiting' | 'returning';
  returnVal?: string;
  highlightIds?: string[];
  highlightRange?: [number, number];
}

export interface MemoryVarEntry {
  name: string;
  value: string;
  pointsTo?: string; // heap block id
  dangling?: boolean;
}

export interface MemoryStackFrameView {
  frameId: string;
  title: string;
  entries: MemoryVarEntry[];
}

export interface MemoryHeapBlock {
  id: string;
  address: string;
  label: string;
  fields: { key: string; value: string; pointsTo?: string }[];
  state?: SemanticState;
  leaked?: boolean;
}

export interface MemorySnapshot {
  stackFrames: MemoryStackFrameView[];
  heapBlocks: MemoryHeapBlock[];
  danglingWarnings?: string[];
  linearBlocks?: {
    address: string;
    label: string;
    value: string;
    state: SemanticState;
    kind: 'array' | 'heap_node' | 'free';
  }[];
}

export interface ArrayItem {
  id: string;
  value: number | string;
  state: SemanticState;
  subLabel?: string; // e.g. 5_A / 5_B stability tag or address
  stabilityTag?: 'A' | 'B';
  badge?: string;
}

export interface PointerMarker {
  name: string;
  index: number;
  color?: SemanticState;
  position?: 'top' | 'bottom';
}

export interface ArrayScene {
  id: string;
  title: string;
  kind: 'array';
  items: ArrayItem[];
  pointers?: PointerMarker[];
  activeRange?: [number, number];
  displayMode?: 'boxes' | 'bars' | 'dual' | 'circular' | 'buckets';
  circularMeta?: {
    capacity: number;
    front: number;
    rear: number;
    size: number;
  };
  buckets?: {
    index: number;
    label: string;
    entries: {
      id: string;
      key: string;
      value?: string;
      state: SemanticState;
      tombstone?: boolean;
    }[];
  }[];
  hashBeam?: {
    key: string;
    hashExpr: string;
    targetBucket: number;
  };
}

export interface LinkedListNode {
  id: string;
  val: string | number;
  address: string;
  nextId: string | null;
  prevId?: string | null;
  state: SemanticState;
  isDummy?: boolean;
  isLeaked?: boolean;
  tag?: string;
}

export interface LinkedListScene {
  id: string;
  title: string;
  kind: 'linked-list';
  mode: 'singly' | 'doubly' | 'circular';
  nodes: LinkedListNode[];
  pointers?: { name: string; nodeId: string | null; state?: SemanticState }[];
  brokenEdgeWarning?: string;
}

export interface TreeNodeData {
  id: string;
  label: string;
  leftId: string | null;
  rightId: string | null;
  state: SemanticState;
  height?: number;
  balanceFactor?: number;
  rangeLabel?: string; // e.g. "(-∞, 10)"
  visitBadge?: string; // e.g. "前/中/后" or order index
  visitPass?: 1 | 2 | 3; // Euler tour pass
  arrayIndex?: number;
  subText?: string;
}

export interface TreeScene {
  id: string;
  title: string;
  kind: 'tree';
  rootId: string | null;
  nodes: TreeNodeData[];
  traversalResult?: { id: string; label: string; state: SemanticState }[];
  auxQueueOrStack?: { label: string; items: string[] };
  rotationLabel?: string;
  isCallTree?: boolean;
}

export interface GraphVertex {
  id: string;
  label: string;
  x: number;
  y: number;
  state: SemanticState;
  distance?: number;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  weight?: number;
  directed: boolean;
  state: SemanticState;
}

export interface GraphScene {
  id: string;
  title: string;
  kind: 'graph';
  directed: boolean;
  weighted: boolean;
  vertices: GraphVertex[];
  edges: GraphEdge[];
  auxStructure?: { title: string; items: string[] };
  visitedSet?: string[];
  showMatrices?: boolean;
}

export interface MatrixCell {
  row: number;
  col: number;
  value: string | number;
  state: SemanticState;
  tooltip?: string;
  formula?: string;
  isBestPath?: boolean;
}

export interface MatrixScene {
  id: string;
  title: string;
  kind: 'matrix';
  mode: 'dp_table' | 'dp_1d' | 'chessboard' | 'grid';
  rowHeaders: string[];
  colHeaders: string[];
  cells: MatrixCell[];
  dependencies?: { from: [number, number]; to: [number, number]; label?: string }[];
  comparisonBubble?: string;
  queenConflicts?: { r1: number; c1: number; r2: number; c2: number }[];
}

export interface SpecialScene {
  id: string;
  title: string;
  kind: 'special';
  variant: 'binary_encoding' | 'utf8_encoding' | 'cpu_cache' | 'hanoi' | 'water_container' | 'fractional_knapsack';
  payload: Record<string, unknown>;
}

export type VisualScene =
  | ArrayScene
  | LinkedListScene
  | TreeScene
  | GraphScene
  | MatrixScene
  | SpecialScene;

export interface StepMetrics {
  comparisons: number;
  reads?: number;
  swapsOrWrites: number;
  auxSpaceUnits: number;
  cacheHits?: number;
  cacheMisses?: number;
}

export interface QuizTriggerHint {
  exerciseId: string;
  prompt: string;
}

export interface StepSnapshot {
  stepId: number;
  semanticTag: SemanticTag;
  isMajorStep: boolean;
  lineMap: Record<LanguageId, number>;
  prevLineMap?: Record<LanguageId, number>;
  variables: WatchVar[];
  callStack: StackFrame[];
  memory?: MemorySnapshot;
  scenes: VisualScene[];
  metrics: StepMetrics;
  explanation: string;
  warningBanner?: string;
  quizTrigger?: QuizTriggerHint;
}

export interface TraceExecutionResult {
  lessonId: string;
  steps: StepSnapshot[];
  codeTemplates: Record<LanguageId, string>;
  lineAnnotations: Record<LanguageId, Partial<Record<number, string>>>;
  bugLines?: Record<LanguageId, number[]>;
  anchorMap?: Record<string, Record<LanguageId, number>>;
  dynamicExercises?: import('./curriculum').ExerciseItem[];
  error?: string;
  terminatedByWatchdog?: boolean;
}
