import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { ExerciseItem } from '../types/curriculum';
import { LanguageId, QuizTriggerHint, StepSnapshot, TraceExecutionResult } from '../types/trace';
import { SnapshotTimelineStore } from './snapshotStore';

export type StepGranularity = 'micro' | 'major';

interface PlayerState {
  lessonId: string;
  timeline: SnapshotTimelineStore;
  steps: StepSnapshot[];
  currentIndex: number;
  isPlaying: boolean;
  speed: number; // 0.25, 0.5, 1, 2, 4
  granularity: StepGranularity;
  predictPauseEnabled: boolean;
  showMemoryDrawer: boolean;
  showLineAnnotations: boolean;
  breakpoints: number[];
  conditionBreakpoint: string;
  hoveredLogicalId: string | null;
  selectedStackFrameId: string | null;
  codeTemplates: Record<LanguageId, string>;
  lineAnnotations: Record<LanguageId, Partial<Record<number, string>>>;
  bugLines: Record<LanguageId, number[]>;
  dynamicExercises: ExerciseItem[];
  pendingQuizTrigger: QuizTriggerHint | null;
  triggeredQuizSteps: number[];
  executionError?: string;
  terminatedByWatchdog?: boolean;

  loadTrace: (trace: TraceExecutionResult, initialStepIndex?: number) => void;
  clearPendingQuizTrigger: () => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  nextSemanticStep: () => void;
  prevSemanticStep: () => void;
  seekTo: (index: number) => void;
  reset: () => void;
  goToEnd: () => void;
  setSpeed: (speed: number) => void;
  stepSpeed: (direction: 'slower' | 'faster') => void;
  setGranularity: (mode: StepGranularity) => void;
  togglePredictPause: () => void;
  toggleMemoryDrawer: (force?: boolean) => void;
  toggleLineAnnotations: () => void;
  toggleBreakpoint: (line: number) => void;
  setConditionBreakpoint: (expr: string) => void;
  setHoveredLogicalId: (id: string | null) => void;
  setSelectedStackFrameId: (id: string | null) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];

export function evaluateConditionBreakpoint(expr: string, step: StepSnapshot): boolean {
  const trimmed = expr.trim();
  if (!trimmed) return false;
  const match = trimmed.match(/^([a-zA-Z_][\w]*)\s*(==|!=|>=|<=|>|<)\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return false;
  const [, varName, op, rhsStr] = match;
  const variable = step.variables.find((v) => v.name === varName);
  if (!variable) return false;
  const lhs = Number(variable.value);
  const rhs = Number(rhsStr);
  if (Number.isNaN(lhs) || Number.isNaN(rhs)) return false;
  switch (op) {
    case '==':
      return lhs === rhs;
    case '!=':
      return lhs !== rhs;
    case '>':
      return lhs > rhs;
    case '<':
      return lhs < rhs;
    case '>=':
      return lhs >= rhs;
    case '<=':
      return lhs <= rhs;
    default:
      return false;
  }
}

function tryTriggerQuizAt(
  state: Pick<PlayerState, 'predictPauseEnabled' | 'steps' | 'triggeredQuizSteps' | 'currentIndex' | 'isPlaying' | 'pendingQuizTrigger'>,
  idx: number
): boolean {
  if (!state.predictPauseEnabled) return false;
  const step = state.steps[idx];
  if (!step?.quizTrigger || state.triggeredQuizSteps.includes(idx)) return false;
  state.currentIndex = idx;
  state.isPlaying = false;
  state.triggeredQuizSteps.push(idx);
  state.pendingQuizTrigger = step.quizTrigger;
  return true;
}

function advanceWithQuizCheck(
  state: Pick<PlayerState, 'predictPauseEnabled' | 'steps' | 'triggeredQuizSteps' | 'currentIndex' | 'isPlaying' | 'pendingQuizTrigger'>,
  targetIdx: number
): void {
  if (tryTriggerQuizAt(state, state.currentIndex)) return;
  if (targetIdx <= state.currentIndex) {
    if (state.currentIndex >= state.steps.length - 1) {
      state.isPlaying = false;
    }
    return;
  }
  for (let i = state.currentIndex + 1; i <= targetIdx; i++) {
    if (tryTriggerQuizAt(state, i)) return;
  }
  state.currentIndex = targetIdx;
  if (state.currentIndex >= state.steps.length - 1) {
    state.isPlaying = false;
  }
}

export const usePlayerStore = create<PlayerState>()(
  immer((set, get) => ({
    lessonId: '',
    timeline: new SnapshotTimelineStore([]),
    steps: [],
    currentIndex: 0,
    isPlaying: false,
    speed: 1,
    granularity: 'micro',
    predictPauseEnabled: true,
    showMemoryDrawer: false,
    showLineAnnotations: true,
    breakpoints: [],
    conditionBreakpoint: '',
    hoveredLogicalId: null,
    selectedStackFrameId: null,
    codeTemplates: { cpp: '', python: '', java: '', javascript: '' },
    lineAnnotations: { cpp: {}, python: {}, java: {}, javascript: {} },
    bugLines: { cpp: [], python: [], java: [], javascript: [] },
    dynamicExercises: [],
    pendingQuizTrigger: null,
    triggeredQuizSteps: [],

    loadTrace: (trace, initialStepIndex = 0) =>
      set((state) => {
        state.lessonId = trace.lessonId;
        state.steps = trace.steps;
        state.timeline = new SnapshotTimelineStore(trace.steps);
        state.currentIndex = Math.max(0, Math.min(initialStepIndex, Math.max(0, trace.steps.length - 1)));
        state.isPlaying = false;
        state.codeTemplates = trace.codeTemplates;
        state.lineAnnotations = trace.lineAnnotations;
        state.bugLines = trace.bugLines ?? { cpp: [], python: [], java: [], javascript: [] };
        state.dynamicExercises = trace.dynamicExercises ?? [];
        state.pendingQuizTrigger = null;
        state.triggeredQuizSteps = [];
        state.executionError = trace.error;
        state.terminatedByWatchdog = trace.terminatedByWatchdog;
        state.selectedStackFrameId = null;
      }),

    clearPendingQuizTrigger: () =>
      set((state) => {
        state.pendingQuizTrigger = null;
      }),

    play: () =>
      set((state) => {
        if (state.steps.length === 0) return;
        if (state.currentIndex >= state.steps.length - 1) {
          state.currentIndex = 0;
          state.triggeredQuizSteps = [];
          state.pendingQuizTrigger = null;
        }
        if (tryTriggerQuizAt(state, state.currentIndex)) return;
        state.isPlaying = true;
      }),

    pause: () =>
      set((state) => {
        state.isPlaying = false;
      }),

    togglePlay: () => {
      const { isPlaying, play, pause } = get();
      if (isPlaying) pause();
      else play();
    },

    stepForward: () =>
      set((state) => {
        const maxIdx = Math.max(0, state.steps.length - 1);
        let targetIdx = Math.min(state.currentIndex + 1, maxIdx);
        if (state.granularity === 'major') {
          let next = state.currentIndex + 1;
          while (next < state.steps.length - 1 && !state.steps[next].isMajorStep) {
            next++;
          }
          targetIdx = Math.min(next, maxIdx);
        }
        advanceWithQuizCheck(state, targetIdx);
      }),

    stepBackward: () =>
      set((state) => {
        state.isPlaying = false;
        if (state.granularity === 'major') {
          let prev = state.currentIndex - 1;
          while (prev > 0 && !state.steps[prev].isMajorStep) {
            prev--;
          }
          state.currentIndex = Math.max(0, prev);
        } else if (state.currentIndex > 0) {
          state.currentIndex -= 1;
        }
      }),

    nextSemanticStep: () =>
      set((state) => {
        state.isPlaying = false;
        let next = state.currentIndex + 1;
        while (next < state.steps.length - 1 && !state.steps[next].isMajorStep) {
          next++;
        }
        const targetIdx = Math.min(next, Math.max(0, state.steps.length - 1));
        advanceWithQuizCheck(state, targetIdx);
      }),

    prevSemanticStep: () =>
      set((state) => {
        state.isPlaying = false;
        let prev = state.currentIndex - 1;
        while (prev > 0 && !state.steps[prev].isMajorStep) {
          prev--;
        }
        state.currentIndex = Math.max(0, prev);
      }),

    seekTo: (index) =>
      set((state) => {
        state.isPlaying = false;
        state.currentIndex = Math.max(0, Math.min(index, Math.max(0, state.steps.length - 1)));
      }),

    reset: () =>
      set((state) => {
        state.isPlaying = false;
        state.currentIndex = 0;
        state.selectedStackFrameId = null;
        state.pendingQuizTrigger = null;
        state.triggeredQuizSteps = [];
      }),

    goToEnd: () =>
      set((state) => {
        state.isPlaying = false;
        state.currentIndex = Math.max(0, state.steps.length - 1);
      }),

    setSpeed: (speed) =>
      set((state) => {
        state.speed = speed;
      }),

    stepSpeed: (direction) =>
      set((state) => {
        const idx = SPEED_OPTIONS.indexOf(state.speed);
        const cur = idx === -1 ? 2 : idx;
        const next =
          direction === 'faster'
            ? Math.min(SPEED_OPTIONS.length - 1, cur + 1)
            : Math.max(0, cur - 1);
        state.speed = SPEED_OPTIONS[next];
      }),

    setGranularity: (mode) =>
      set((state) => {
        state.granularity = mode;
      }),

    togglePredictPause: () =>
      set((state) => {
        state.predictPauseEnabled = !state.predictPauseEnabled;
      }),

    toggleMemoryDrawer: (force) =>
      set((state) => {
        state.showMemoryDrawer = force !== undefined ? force : !state.showMemoryDrawer;
      }),

    toggleLineAnnotations: () =>
      set((state) => {
        state.showLineAnnotations = !state.showLineAnnotations;
      }),

    toggleBreakpoint: (line) =>
      set((state) => {
        const idx = state.breakpoints.indexOf(line);
        if (idx >= 0) state.breakpoints.splice(idx, 1);
        else state.breakpoints.push(line);
      }),

    setConditionBreakpoint: (expr) =>
      set((state) => {
        state.conditionBreakpoint = expr;
      }),

    setHoveredLogicalId: (id) =>
      set((state) => {
        state.hoveredLogicalId = id;
      }),

    setSelectedStackFrameId: (id) =>
      set((state) => {
        state.selectedStackFrameId = id;
      }),
  }))
);
