import {
  LanguageId,
  MemorySnapshot,
  QuizTriggerHint,
  SemanticTag,
  StackFrame,
  StepMetrics,
  StepSnapshot,
  VisualScene,
  WatchVar,
} from '../types/trace';

export interface StepEmitInput {
  semanticTag?: SemanticTag;
  isMajorStep?: boolean;
  anchor?: string;
  lineMap?: Record<LanguageId, number>;
  variables?: Record<string, string | number | boolean>;
  scenes: VisualScene[];
  memory?: MemorySnapshot;
  explanation: string;
  warningBanner?: string;
  quizTrigger?: QuizTriggerHint;
  auxSpaceUnits?: number;
  comparisonsDelta?: number;
  swapsDelta?: number;
  cacheHitsDelta?: number;
  cacheMissesDelta?: number;
}

export class CodeTracer {
  private steps: StepSnapshot[] = [];
  private callStack: StackFrame[] = [];
  private prevVars: Record<string, string> = {};
  private prevLineMap?: Record<LanguageId, number>;
  private anchorMap: Record<string, Record<LanguageId, number>> = {};
  private comparisons = 0;
  private swapsOrWrites = 0;
  private cacheHits = 0;
  private cacheMisses = 0;
  private maxSteps: number;
  public truncated = false;

  constructor(maxSteps = 3000) {
    this.maxSteps = maxSteps;
  }

  public setAnchorMap(anchorMap: Record<string, Record<LanguageId, number>>): void {
    this.anchorMap = anchorMap;
  }

  public resolveLineMap(anchorOrLineMap: { anchor?: string; lineMap?: Record<LanguageId, number> }): Record<LanguageId, number> {
    if (anchorOrLineMap.anchor !== undefined) {
      const mapped = this.anchorMap[anchorOrLineMap.anchor];
      if (!mapped) {
        throw new Error(
          `Unresolved @step anchor "${anchorOrLineMap.anchor}". Available anchors: [${Object.keys(this.anchorMap).join(', ')}]`
        );
      }
      return { ...mapped };
    }
    if (anchorOrLineMap.lineMap) {
      return { ...anchorOrLineMap.lineMap };
    }
    return { cpp: 1, python: 1, java: 1, javascript: 1 };
  }

  public pushFrame(
    fnName: string,
    args: string,
    locals: Record<string, string | number | boolean> = {},
    options?: {
      line?: number;
      highlightIds?: string[];
      highlightRange?: [number, number];
    }
  ): string {
    const id = `frame_${this.callStack.length}_${fnName}_${this.steps.length}`;
    if (this.callStack.length > 0) {
      this.callStack[this.callStack.length - 1].status = 'waiting';
    }
    this.callStack.push({
      id,
      fnName,
      args,
      locals: Object.entries(locals).map(([name, val]) => ({
        name,
        value: String(val),
      })),
      line: options?.line,
      status: 'running',
      highlightIds: options?.highlightIds,
      highlightRange: options?.highlightRange,
    });
    return id;
  }

  public updateTopFrame(
    locals: Record<string, string | number | boolean>,
    options?: { line?: number; highlightIds?: string[]; highlightRange?: [number, number] }
  ): void {
    if (this.callStack.length === 0) return;
    const top = this.callStack[this.callStack.length - 1];
    top.locals = Object.entries(locals).map(([name, val]) => ({
      name,
      value: String(val),
    }));
    if (options?.line !== undefined) top.line = options.line;
    if (options?.highlightIds) top.highlightIds = options.highlightIds;
    if (options?.highlightRange) top.highlightRange = options.highlightRange;
  }

  public popFrame(returnVal?: string): void {
    if (this.callStack.length === 0) return;
    this.callStack.pop();
    if (this.callStack.length > 0) {
      const top = this.callStack[this.callStack.length - 1];
      top.status = 'running';
      if (returnVal !== undefined) {
        top.returnVal = returnVal;
      }
    }
  }

  public getStackDepth(): number {
    return this.callStack.length;
  }

  public addMetrics(comparisonsDelta = 0, swapsDelta = 0): void {
    this.comparisons += comparisonsDelta;
    this.swapsOrWrites += swapsDelta;
  }

  public emit(input: StepEmitInput): boolean {
    if (this.steps.length >= this.maxSteps) {
      this.truncated = true;
      return false;
    }

    if (input.comparisonsDelta) this.comparisons += input.comparisonsDelta;
    if (input.swapsDelta) this.swapsOrWrites += input.swapsDelta;
    if (input.cacheHitsDelta) this.cacheHits += input.cacheHitsDelta;
    if (input.cacheMissesDelta) this.cacheMisses += input.cacheMissesDelta;

    const currentVars: WatchVar[] = [];
    const nextPrev: Record<string, string> = {};
    const rawVars = input.variables ?? {};

    for (const [name, rawVal] of Object.entries(rawVars)) {
      const strVal = String(rawVal);
      const prev = this.prevVars[name];
      const changed = prev !== undefined && prev !== strVal;
      currentVars.push({
        name,
        value: strVal,
        prevValue: prev,
        changed,
      });
      nextPrev[name] = strVal;
    }

    const metrics: StepMetrics = {
      comparisons: this.comparisons,
      swapsOrWrites: this.swapsOrWrites,
      auxSpaceUnits: input.auxSpaceUnits ?? Math.max(1, this.callStack.length),
      cacheHits: this.cacheHits || undefined,
      cacheMisses: this.cacheMisses || undefined,
    };

    const resolvedLineMap = this.resolveLineMap(input);

    const snapshot: StepSnapshot = {
      stepId: this.steps.length,
      semanticTag: input.semanticTag ?? 'step',
      isMajorStep: input.isMajorStep ?? input.semanticTag !== 'step',
      lineMap: resolvedLineMap,
      prevLineMap: this.prevLineMap ? { ...this.prevLineMap } : undefined,
      variables: currentVars,
      callStack: this.callStack.map((frame) => ({
        ...frame,
        locals: frame.locals.map((l) => ({ ...l })),
        highlightIds: frame.highlightIds ? [...frame.highlightIds] : undefined,
        highlightRange: frame.highlightRange ? [...frame.highlightRange] as [number, number] : undefined,
      })),
      memory: input.memory ? structuredClone(input.memory) : undefined,
      scenes: structuredClone(input.scenes),
      metrics,
      explanation: input.explanation,
      warningBanner: input.warningBanner,
      quizTrigger: input.quizTrigger,
    };

    this.steps.push(snapshot);
    this.prevVars = nextPrev;
    this.prevLineMap = resolvedLineMap;
    return true;
  }

  public getSteps(): StepSnapshot[] {
    return this.steps;
  }
}
