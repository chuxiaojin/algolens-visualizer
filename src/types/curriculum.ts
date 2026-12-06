import { LanguageId } from './trace';

export type StageId =
  | 'stage-1'
  | 'stage-2'
  | 'stage-3'
  | 'stage-4'
  | 'stage-5'
  | 'stage-6a'
  | 'stage-6b';

export interface StageMeta {
  id: StageId;
  title: string;
  referenceChapters: string;
  estimatedHours: string;
  description: string;
  sortOrder: number;
}

export interface LessonPreset {
  id: string;
  name: string;
  description?: string;
  isEdgeCase?: boolean;
  input: Record<string, unknown>;
}

export interface FaultToggleOption {
  id: string;
  label: string;
  description: string;
  defaultValue: boolean;
}

export interface LessonControlOption {
  key: string;
  label: string;
  type: 'select' | 'boolean' | 'number' | 'text';
  options?: { label: string; value: string }[];
  defaultValue: unknown;
}

export type ExerciseType =
  | 'predict_next_step'
  | 'interactive_manipulation'
  | 'code_fill'
  | 'multiple_choice';

export interface ExerciseItem {
  id: string;
  lessonId: string;
  type: ExerciseType;
  title: string;
  prompt: string;
  triggerStepIndex?: number;
  // predict_next_step
  targetSceneId?: string;
  expectedTargetId?: string;
  expectedTargetIds?: string[];
  // interactive_manipulation
  manipulationMode?: 'swap_array' | 'choose_rotation' | 'fill_dp_cell';
  manipulationData?: Record<string, unknown>;
  // code_fill
  language?: LanguageId;
  codeBefore?: string;
  codeAfter?: string;
  placeholder?: string;
  acceptedAnswers?: string[];
  // multiple_choice
  options?: { id: string; text: string; wrongReason?: string }[];
  correctOptionId?: string;
  explanation: string;
}

export interface LessonMeta {
  id: string;
  stageId: StageId;
  title: string;
  chapterTag: string;
  isOptional: boolean;
  prerequisites: string[];
  summary: string;
  commonPitfalls: string[];
  supportsMemoryView: boolean;
  presets: LessonPreset[];
  controls: LessonControlOption[];
  faultToggles: FaultToggleOption[];
  exercises: ExerciseItem[];
}

export interface UserProgressRecord {
  lessonId: string;
  status: 'not_started' | 'in_progress' | 'mastered';
  masteryScore: number;
  lastStepIndex: number;
  lastVisitedAt: string;
}

export interface NoteBookmarkRecord {
  id: string;
  lessonId: string;
  lessonTitle: string;
  stepIndex: number;
  inputSnapshot: Record<string, unknown>;
  markdownNote: string;
  summaryText: string;
  createdAt: string;
}

export interface WrongAnswerRecord {
  id: string;
  exerciseId: string;
  lessonId: string;
  title: string;
  prompt: string;
  userAnswer: string;
  explanation: string;
  stepIndex: number;
  wrongCount: number;
  nextReviewAt: string;
  lastWrongAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  preferredLang: LanguageId;
  themeMode: 'light' | 'dark';
  colorblindMode: boolean;
  defaultSpeed: number;
  preferMajorSteps: boolean;
  customInputsCount: number;
  stepBackwardCount: number;
  predictFirstTryCorrect: number;
  predictFirstTryTotal: number;
  predictSecondTryCorrect: number;
  predictSecondTryTotal: number;
}
