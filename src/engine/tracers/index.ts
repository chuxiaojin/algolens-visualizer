import { LessonMeta, StageMeta } from '../../types/curriculum';
import { TraceExecutionResult } from '../../types/trace';
import { buildDynamicExercisesAndTriggers } from '../dynamicExercises';
import { LESSONS, STAGES } from './curriculumData';
import { runStage1Lesson } from './stage1Foundations';
import { runStage2Lesson } from './stage2Linear';
import { runStage3Lesson } from './stage3Hashing';
import { runStage4Lesson } from './stage4TreesHeaps';
import { runStage5Lesson } from './stage5Graphs';
import { runStage6aLesson } from './stage6aSearchSort';
import { runStage6bLesson } from './stage6bParadigms';

export { STAGES, LESSONS };

export function getStageById(stageId: string): StageMeta | undefined {
  return STAGES.find((s) => s.id === stageId);
}

export function getLessonById(lessonId: string): LessonMeta | undefined {
  return LESSONS.find((l) => l.id === lessonId);
}

export function executeLessonTracer(
  lessonId: string,
  input?: Record<string, unknown>,
  controls?: Record<string, unknown>,
  faults?: Record<string, boolean>
): TraceExecutionResult {
  const lesson = getLessonById(lessonId);
  if (!lesson) {
    throw new Error(`Unknown lessonId: ${lessonId}`);
  }

  const mergedInput = { ...(lesson.presets[0]?.input ?? {}), ...(input ?? {}) };
  const mergedControls: Record<string, unknown> = {};
  for (const c of lesson.controls) {
    mergedControls[c.key] = c.defaultValue;
  }
  Object.assign(mergedControls, controls ?? {});

  const mergedFaults: Record<string, boolean> = {};
  for (const f of lesson.faultToggles) {
    mergedFaults[f.id] = f.defaultValue;
  }
  Object.assign(mergedFaults, faults ?? {});

  let result: TraceExecutionResult;
  switch (lesson.stageId) {
    case 'stage-1':
      result = runStage1Lesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
    case 'stage-2':
      result = runStage2Lesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
    case 'stage-3':
      result = runStage3Lesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
    case 'stage-4':
      result = runStage4Lesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
    case 'stage-5':
      result = runStage5Lesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
    case 'stage-6a':
      result = runStage6aLesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
    case 'stage-6b':
    default:
      result = runStage6bLesson(lessonId, mergedInput, mergedControls, mergedFaults);
      break;
  }

  result.dynamicExercises = buildDynamicExercisesAndTriggers(lesson, result.steps, mergedControls);
  return result;
}
