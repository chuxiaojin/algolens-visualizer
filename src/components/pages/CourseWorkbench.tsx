import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import { LESSONS, STAGES, executeLessonTracer, getLessonById } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { evaluateConditionBreakpoint, usePlayerStore } from '../../engine/playerStore';
import { getBeginnerGuide } from '../../engine/beginnerGuides';
import { SceneCanvas } from '../renderers/SceneCanvas';
import { TimelineBar } from '../workbench/TimelineBar';
import { CodeSyncPanel } from '../workbench/CodeSyncPanel';
import { WatchAndStack } from '../workbench/WatchAndStack';
import { DataConfigurator } from '../workbench/DataConfigurator';
import { ExerciseOverlay } from '../workbench/ExerciseOverlay';
import { AiTutorDrawer } from '../workbench/AiTutorDrawer';
import { BeginnerGuideCard } from '../workbench/BeginnerGuideCard';
import { ExerciseItem } from '../../types/curriculum';
import { SemanticTag } from '../../types/trace';

const TAG_LABEL_MAP: Record<SemanticTag, { label: string; color: string }> = {
  init: { label: '初始化', color: 'var(--text-secondary)' },
  compare: { label: '比较', color: 'var(--sem-compare-text)' },
  swap: { label: '交换 / 调整', color: 'var(--sem-swap-text)' },
  write: { label: '写入更新', color: 'var(--sem-swap-text)' },
  rehash: { label: '扩容重映射', color: 'var(--sem-pivot-text)' },
  rotate: { label: '树旋转', color: 'var(--sem-pivot-text)' },
  dp_fill: { label: '状态转移', color: 'var(--sem-compare-text)' },
  prune: { label: '剪枝', color: 'var(--sem-conflict-text)' },
  found: { label: '命中', color: 'var(--sem-done-text)' },
  push: { label: '入栈 / 深入', color: 'var(--sem-pivot-text)' },
  pop: { label: '出栈 / 回溯', color: 'var(--sem-swap-text)' },
  step: { label: '执行', color: 'var(--text-secondary)' },
  warning: { label: '边界异常', color: 'var(--sem-conflict-text)' },
  complete: { label: '完成', color: 'var(--sem-done-text)' },
};

export const CourseWorkbench: React.FC = () => {
  const {
    activeLessonId,
    learningMode,
    openLesson,
    pendingRestoreStepIndex,
    pendingRestoreInput,
    clearPendingRestore,
    profile,
    progressMap,
    updateLessonProgress,
    addBookmark,
    recordParticipation,
    setShortcutModalOpen,
  } = useAppStore();

  const isBeginner = learningMode === 'beginner';

  const {
    steps,
    currentIndex,
    isPlaying,
    speed,
    showMemoryDrawer,
    conditionBreakpoint,
    hoveredLogicalId,
    selectedStackFrameId,
    codeTemplates,
    dynamicExercises,
    pendingQuizTrigger,
    clearPendingQuizTrigger,
    loadTrace,
    stepForward,
    stepBackward,
    nextSemanticStep,
    prevSemanticStep,
    togglePlay,
    pause,
    reset,
    stepSpeed,
    toggleMemoryDrawer,
    setHoveredLogicalId,
    setGranularity,
    setSpeed,
  } = usePlayerStore();

  const lessonIdx = Math.max(0, LESSONS.findIndex((l) => l.id === activeLessonId));
  const lesson = getLessonById(activeLessonId) ?? LESSONS[0];
  const prevLesson = lessonIdx > 0 ? LESSONS[lessonIdx - 1] : null;
  const nextLesson = lessonIdx < LESSONS.length - 1 ? LESSONS[lessonIdx + 1] : null;
  const guide = getBeginnerGuide(lesson.id);

  const [inputState, setInputState] = useState<Record<string, unknown>>(lesson.presets[0]?.input ?? {});
  const [controlState, setControlState] = useState<Record<string, unknown>>({});
  const [faultState, setFaultState] = useState<Record<string, boolean>>({});
  const [rightTab, setRightTab] = useState<'code' | 'vars' | 'stack'>('code');
  const [beginnerRightTab, setBeginnerRightTab] = useState<'understand' | 'code' | 'experiment'>('understand');
  const [guideCollapsed, setGuideCollapsed] = useState(false);
  const [bottomMode, setBottomMode] = useState<'guide' | 'quiz'>('guide');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobilePaneTab, setMobilePaneTab] = useState<'vars' | 'code' | 'quiz'>('vars');
  const [aiOpen, setAiOpen] = useState(false);
  const [armedExercise, setArmedExercise] = useState<ExerciseItem | null>(null);
  const [predictClickTarget, setPredictClickTarget] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1440);

  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset parameters & trace when activeLessonId changes
  useEffect(() => {
    const defaultInput = pendingRestoreInput ?? lesson.presets[0]?.input ?? {};
    const defaultControls: Record<string, unknown> = {};
    for (const c of lesson.controls) defaultControls[c.key] = c.defaultValue;
    const defaultFaults: Record<string, boolean> = {};
    for (const f of lesson.faultToggles) defaultFaults[f.id] = f.defaultValue;

    setInputState(defaultInput);
    setControlState(defaultControls);
    setFaultState(defaultFaults);
    setArmedExercise(null);
    setPredictClickTarget(null);
    setGuideCollapsed(false);

    const trace = executeLessonTracer(lesson.id, defaultInput, defaultControls, defaultFaults);
    loadTrace(trace, pendingRestoreStepIndex ?? 0);
    setSpeed(profile.defaultSpeed);
    setGranularity(profile.preferMajorSteps ? 'major' : 'micro');
    if (pendingRestoreStepIndex !== null || pendingRestoreInput !== null) {
      clearPendingRestore();
    }
    updateLessonProgress(lesson.id, 'in_progress', 20, pendingRestoreStepIndex ?? 0);
  }, [lesson.id]);

  const rerunTracer = (
    nextInput: Record<string, unknown>,
    nextControls: Record<string, unknown>,
    nextFaults: Record<string, boolean>
  ) => {
    setArmedExercise(null);
    setPredictClickTarget(null);
    const trace = executeLessonTracer(lesson.id, nextInput, nextControls, nextFaults);
    loadTrace(trace, 0);
  };

  // Auto-play timer + conditional breakpoint
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(120, Math.round(780 / speed));
    const timer = setInterval(() => {
      const state = usePlayerStore.getState();
      if (state.currentIndex >= state.steps.length - 1) {
        pause();
        return;
      }
      state.stepForward();
      const latest = usePlayerStore.getState();
      const nextStep = latest.steps[latest.currentIndex];
      if (
        !latest.pendingQuizTrigger &&
        nextStep &&
        conditionBreakpoint.trim() &&
        evaluateConditionBreakpoint(conditionBreakpoint, nextStep)
      ) {
        pause();
        setToastMsg(`命中条件断点 (${conditionBreakpoint})，已暂停。`);
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, speed, conditionBreakpoint, lesson.id]);

  // Unified quiz trigger handler
  useEffect(() => {
    if (!pendingQuizTrigger) return;
    const activeExList = dynamicExercises.length > 0 ? dynamicExercises : lesson.exercises;
    const ex = activeExList.find((e) => e.id === pendingQuizTrigger.exerciseId);
    if (ex) {
      setBottomMode('quiz');
      setBeginnerRightTab('understand');
      setMobilePaneTab('quiz');
      setArmedExercise(ex);
      setToastMsg(`步骤提问：${pendingQuizTrigger.prompt}`);
    }
    clearPendingQuizTrigger();
  }, [pendingQuizTrigger, dynamicExercises, lesson.exercises, clearPendingQuizTrigger]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('.monaco-editor'));
      if (inInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' && e.shiftKey) {
        e.preventDefault();
        nextSemanticStep();
      } else if (e.key === 'ArrowLeft' && e.shiftKey) {
        e.preventDefault();
        prevSemanticStep();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepForward();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBackward();
      } else if (e.key === 'Home' || e.key.toLowerCase() === 'r') {
        e.preventDefault();
        reset();
      } else if (e.key === '[') {
        stepSpeed('slower');
      } else if (e.key === ']') {
        stepSpeed('faster');
      } else if (e.key.toLowerCase() === 'm') {
        if (lesson.supportsMemoryView) toggleMemoryDrawer();
      } else if (e.key === '1') {
        setRightTab('code');
        setBeginnerRightTab('understand');
      } else if (e.key === '2') {
        setRightTab('vars');
        setBeginnerRightTab('code');
      } else if (e.key === '3') {
        setRightTab('stack');
        setBeginnerRightTab('experiment');
      } else if (e.key === '?') {
        setShortcutModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lesson.supportsMemoryView]);

  const currentStep = steps[currentIndex];
  const selectedFrame = currentStep?.callStack.find((f) => f.id === selectedStackFrameId);
  const currentCodeLines = (codeTemplates[profile.preferredLang] ?? '').split('\n');
  const changedVars = (currentStep?.variables ?? []).filter((v) => v.changed);
  const tagInfo = TAG_LABEL_MAP[currentStep?.semanticTag ?? 'step'] ?? TAG_LABEL_MAP.step;

  const isDesktopWide = windowWidth >= 1280;
  const isMobile = windowWidth < 768;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3400);
  };

  const handleSaveBookmark = async () => {
    await addBookmark({
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      stepIndex: currentIndex,
      inputSnapshot: inputState,
      markdownNote: currentStep?.explanation ?? '',
      summaryText: `第 ${currentIndex + 1}/${steps.length} 步 · ${currentStep?.variables.map((v) => `${v.name}=${v.value}`).slice(0, 4).join(', ')}`,
    });
    showToast('已将该帧快照保存至个人笔记。');
  };

  const handleReportUnclear = async () => {
    fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lessonId: lesson.id,
        stepId: currentIndex,
        comment: '这一步没看懂',
        inputSnapshot: inputState,
      }),
    }).catch(() => {});
    setAiOpen(true);
  };

  const handleGraphModify = (nextGraph: {
    vertices: { id: string; label: string; x: number; y: number }[];
    edges: { from: string; to: string; weight: number }[];
    directed: boolean;
    weighted: boolean;
  }) => {
    const nextInput = { ...inputState, graph: nextGraph };
    setInputState(nextInput);
    rerunTracer(nextInput, controlState, faultState);
  };

  const handleTreeAction = (action: { type: 'add_leaf' | 'delete_node'; nodeId: string }) => {
    if (action.type !== 'add_leaf') return;
    if (lesson.id !== '07-1-binary-tree-traversal' && lesson.id !== '07-2-binary-tree-array') return;
    const match = action.nodeId.match(/^tn_(\d+)$/);
    if (!match) return;
    const idx = Number(match[1]);
    const baseTree = Array.isArray(inputState.tree)
      ? [...(inputState.tree as (number | null)[])]
      : [1, 2, 3, 4, 5, 6, 7];
    const leftIdx = 2 * idx + 1;
    const rightIdx = 2 * idx + 2;
    const targetIdx =
      baseTree[leftIdx] === undefined || baseTree[leftIdx] === null
        ? leftIdx
        : baseTree[rightIdx] === undefined || baseTree[rightIdx] === null
        ? rightIdx
        : -1;
    if (targetIdx < 0 || targetIdx > 30) {
      showToast('该节点左右子节点均已存在或已达深度上限。');
      return;
    }
    while (baseTree.length <= targetIdx) baseTree.push(null);
    baseTree[targetIdx] = targetIdx + 1;
    const nextInput = { ...inputState, tree: baseTree };
    setInputState(nextInput);
    rerunTracer(nextInput, controlState, faultState);
  };

  const handleControlChange = (key: string, val: unknown) => {
    const next = { ...controlState, [key]: val };
    setControlState(next);
    rerunTracer(inputState, next, faultState);
  };

  const handleFaultToggle = (fid: string, val: boolean) => {
    const nextFaults = { ...faultState, [fid]: val };
    const nextControls =
      fid === 'forwardOrderBug' && val
        ? { ...controlState, dpStage: 'dp_1d' }
        : controlState;
    setFaultState(nextFaults);
    if (nextControls !== controlState) setControlState(nextControls);
    rerunTracer(inputState, nextControls, nextFaults);
  };

  const activeExercises = dynamicExercises.length > 0 ? dynamicExercises : lesson.exercises;
  const primarySelectControl = lesson.controls.find((c) => c.type === 'select' && (c.options?.length ?? 0) > 1);
  const stageObj = STAGES.find((s) => s.id === lesson.stageId);
  const lessonNumStr = String(lessonIdx + 1).padStart(2, '0');

  const courseDirectoryTree = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {STAGES.map((st) => (
        <div key={st.id}>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', padding: '2px 6px', marginBottom: 4 }}>
            {st.title}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {LESSONS.filter((l) => l.stageId === st.id).map((l) => {
              const active = l.id === lesson.id;
              const mastered = progressMap[l.id]?.status === 'mastered';
              const subControl = active ? l.controls.find((c) => c.type === 'select' && (c.options?.length ?? 0) > 1) : undefined;
              return (
                <div key={l.id}>
                  <button
                    type="button"
                    onClick={() => {
                      openLesson(l.id);
                      setDrawerOpen(false);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '6px 8px',
                      borderRadius: 6,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 6,
                      background: active ? 'var(--bg-subtle)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <span>
                      {l.title}
                      {l.isOptional ? ' [选学]' : ''}
                    </span>
                    {mastered && (
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: 'var(--sem-done-border)',
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </button>
                  {subControl?.options && (
                    <div style={{ paddingLeft: 14, marginTop: 2, marginBottom: 4, display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {subControl.options.map((op) => {
                        const subActive = String(controlState[subControl.key] ?? subControl.defaultValue) === op.value;
                        return (
                          <button
                            key={op.value}
                            type="button"
                            onClick={() => handleControlChange(subControl.key, op.value)}
                            style={{
                              textAlign: 'left',
                              padding: '3px 8px',
                              borderRadius: 5,
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: 11.5,
                              background: 'transparent',
                              color: subActive ? 'var(--accent)' : 'var(--text-muted)',
                              fontWeight: subActive ? 600 : 400,
                            }}
                          >
                            {subActive ? '▸ ' : '· '}
                            {op.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const proLeftSidebar = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="card" style={{ padding: 12, maxHeight: 310, overflowY: 'auto' }}>
        {courseDirectoryTree}
      </div>
      <DataConfigurator
        lesson={lesson}
        currentInput={inputState}
        controls={controlState}
        faults={faultState}
        onApplyInput={(next) => {
          setInputState(next);
          rerunTracer(next, controlState, faultState);
        }}
        onChangeControl={handleControlChange}
        onToggleFault={handleFaultToggle}
      />
    </div>
  );

  /* Unified Interactive Figure Block (Mode/Sample strip + Clean Canvas + Integrated Caption + Integrated Timeline) */
  const unifiedFigureBlock = (
    <div
      className={`card ${armedExercise ? 'predict-active-frame' : ''}`}
      style={{ overflow: 'hidden', background: 'var(--bg-surface)' }}
    >
      {/* Integrated Mode & Sample Switcher Bar (Beginner reading mode) */}
      {isBeginner && (primarySelectControl || lesson.presets.length > 1) && (
        <div
          style={{
            padding: '9px 16px',
            borderBottom: '1px solid var(--border-color)',
            background: 'var(--bg-code)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          {primarySelectControl?.options && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{primarySelectControl.label}</span>
              {primarySelectControl.options.length <= 5 ? (
                <div className="segmented-control">
                  {primarySelectControl.options.map((op) => {
                    const active = String(controlState[primarySelectControl.key] ?? primarySelectControl.defaultValue) === op.value;
                    return (
                      <button
                        key={op.value}
                        type="button"
                        className={`segmented-item ${active ? 'segmented-item-active' : ''}`}
                        onClick={() => handleControlChange(primarySelectControl.key, op.value)}
                      >
                        {op.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <select
                  value={String(controlState[primarySelectControl.key] ?? primarySelectControl.defaultValue)}
                  onChange={(e) => handleControlChange(primarySelectControl.key, e.target.value)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 6,
                    border: '1px solid var(--border-strong)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  {primarySelectControl.options.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {lesson.presets.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>样本</span>
              {lesson.presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="btn btn-sm"
                  style={{ fontSize: 11.5 }}
                  onClick={() => {
                    recordParticipation('custom_input');
                    setInputState(p.input);
                    rerunTracer(p.input, controlState, faultState);
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <SceneCanvas
        step={currentStep}
        hoveredId={hoveredLogicalId}
        onHoverId={setHoveredLogicalId}
        showMemoryDrawer={showMemoryDrawer}
        supportsMemoryView={lesson.supportsMemoryView}
        onToggleMemory={() => toggleMemoryDrawer()}
        beginnerMode={isBeginner}
        embedded
        highlightIds={selectedFrame?.highlightIds}
        highlightRange={selectedFrame?.highlightRange}
        predictMode={Boolean(armedExercise)}
        onPredictClick={(tid) => setPredictClickTarget(tid)}
        onModifyGraph={lesson.id === '09-1-graph-and-traversal' ? handleGraphModify : undefined}
        onTreeAction={
          lesson.id === '07-1-binary-tree-traversal' || lesson.id === '07-2-binary-tree-array'
            ? handleTreeAction
            : undefined
        }
      />

      {/* Integrated Figure Caption (Clean textbook caption directly under diagram) */}
      {currentStep && (
        <div
          style={{
            padding: '13px 16px',
            borderTop: '1px solid var(--border-color)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
              <span className="mono" style={{ color: 'var(--text-muted)' }}>
                步骤 {String(currentIndex + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
              </span>
              <span style={{ fontWeight: 600, color: tagInfo.color }}>{tagInfo.label}</span>
              {changedVars.slice(0, 3).map((v) => (
                <span key={v.name} className="mono" style={{ fontSize: 11.5, color: 'var(--sem-swap-text)' }}>
                  {v.name}: {v.prevValue !== undefined ? `${v.prevValue} → ` : ''}
                  {v.value}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={handleReportUnclear}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                fontSize: 12,
                color: 'var(--text-muted)',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              没看懂这一步？
            </button>
          </div>

          <div style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-primary)' }}>
            {currentStep.explanation}
          </div>
        </div>
      )}

      <TimelineBar embedded />
    </div>
  );

  /* Book-Style Prev / Next Chapter Bar */
  const chapterFooter = (
    <nav
      aria-label="上下节导航"
      style={{
        marginTop: 12,
        paddingTop: 16,
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
      }}
    >
      {prevLesson ? (
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => openLesson(prevLesson.id)}
          style={{ padding: '6px 4px', color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={14} /> 上一节：{prevLesson.title}
        </button>
      ) : (
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>已是第一节</span>
      )}

      {nextLesson ? (
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => openLesson(nextLesson.id)}
        >
          下一节：{nextLesson.title} <ArrowRight size={14} />
        </button>
      ) : (
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>已是最后一节</span>
      )}
    </nav>
  );

  return (
    <div
      style={{
        maxWidth: isBeginner ? 1360 : 1560,
        margin: '0 auto',
        padding: isMobile ? '12px 12px 32px' : '16px 24px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      {/* Quiet Top Sub-Header Line (No surrounding card box!) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          paddingBottom: 10,
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13 }}>
          {(isBeginner || !isDesktopWide) && (
            <button type="button" className="btn btn-sm" onClick={() => setDrawerOpen(true)}>
              <Menu size={13} /> 目录
            </button>
          )}
          <span style={{ color: 'var(--text-muted)' }}>{stageObj?.title}</span>
          <ChevronRight size={13} color="var(--text-muted)" />
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lesson.title}</span>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            ({lessonIdx + 1}/{LESSONS.length})
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-ghost" onClick={handleSaveBookmark}>
            <BookmarkPlus size={13} /> 收藏此帧
          </button>
          {!isBeginner && (
            <button
              type="button"
              className={`btn btn-sm ${bottomMode === 'quiz' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setBottomMode((m) => (m === 'quiz' ? 'guide' : 'quiz'))}
            >
              {bottomMode === 'quiz' ? '隐藏练习' : `随堂练习 (${activeExercises.length})`}
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm ${aiOpen ? 'btn-accent' : 'btn-ghost'}`}
            onClick={() => setAiOpen((o) => !o)}
          >
            步骤解析
          </button>
        </div>
      </div>

      {toastMsg && (
        <div
          style={{
            padding: '9px 14px',
            borderRadius: 6,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-strong)',
            borderLeft: '3px solid var(--accent)',
            color: 'var(--text-primary)',
            fontSize: 13,
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* Slide-over Course Directory Drawer */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(28, 25, 23, 0.42)',
            zIndex: 60,
            display: 'flex',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 320,
              maxWidth: '90vw',
              height: '100%',
              background: 'var(--bg-app)',
              padding: 18,
              overflowY: 'auto',
              borderRight: '1px solid var(--border-color)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, marginBottom: 12, borderBottom: '1px solid var(--border-color)' }}>
              <strong className="font-serif" style={{ fontSize: 16 }}>课程目录</strong>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDrawerOpen(false)}>
                <X size={15} />
              </button>
            </div>
            {isBeginner ? courseDirectoryTree : proLeftSidebar}
          </div>
        </div>
      )}

      {/* Main Responsive Layout */}
      {isMobile ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isBeginner && (
            <BeginnerGuideCard
              guide={guide}
              lessonTitle={lesson.title}
              stageTitle={stageObj?.title}
              lessonNumber={lessonNumStr}
              isOptional={lesson.isOptional}
              collapsed={guideCollapsed}
              onToggleCollapsed={() => setGuideCollapsed((c) => !c)}
            />
          )}
          {unifiedFigureBlock}
          <div className="tab-bar">
            {(
              [
                { id: 'vars', label: '变量与调用栈' },
                { id: 'code', label: '对照代码' },
                { id: 'quiz', label: `练习 (${activeExercises.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tab-btn ${mobilePaneTab === t.id ? 'tab-btn-active' : ''}`}
                onClick={() => setMobilePaneTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          {mobilePaneTab === 'vars' && <WatchAndStack section="all" bare />}
          {mobilePaneTab === 'code' && (
            <div className="card" style={{ padding: 10, height: 340 }}>
              <CodeSyncPanel lessonId={lesson.id} currentInput={inputState} />
            </div>
          )}
          {mobilePaneTab === 'quiz' && (
            <ExerciseOverlay
              exercises={activeExercises}
              currentStepIndex={currentIndex}
              predictArmedExerciseId={armedExercise?.id ?? null}
              onArmPredictMode={(ex) => setArmedExercise(ex)}
              lastPredictTarget={predictClickTarget}
              onClearPredictTarget={() => setPredictClickTarget(null)}
              onCompletedLesson={() => updateLessonProgress(lesson.id, 'mastered', 100, currentIndex)}
            />
          )}
          {chapterFooter}
        </div>
      ) : isBeginner ? (
        /* Reading Mode: Calm Interactive Book Layout (Generous whitespace, hairline dividers, zero card clutter) */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.58fr) minmax(330px, 0.85fr)',
            gap: 28,
            alignItems: 'start',
          }}
        >
          {/* Left Reading & Visual Figure Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <BeginnerGuideCard
              guide={guide}
              lessonTitle={lesson.title}
              stageTitle={stageObj?.title}
              lessonNumber={lessonNumStr}
              isOptional={lesson.isOptional}
              collapsed={guideCollapsed}
              onToggleCollapsed={() => setGuideCollapsed((c) => !c)}
            />

            {unifiedFigureBlock}

            {lesson.commonPitfalls.length > 0 && (
              <div
                style={{
                  paddingLeft: 14,
                  borderLeft: '2px solid var(--border-strong)',
                  fontSize: 13,
                  lineHeight: 1.7,
                  color: 'var(--text-secondary)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>常见误区：</strong>
                {lesson.commonPitfalls.join('；')}
              </div>
            )}

            {chapterFooter}
          </div>

          {/* Right Quiet Companion Column (Underline tabs, flat surface) */}
          <aside
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              paddingLeft: 24,
              borderLeft: '1px solid var(--border-color)',
            }}
          >
            {aiOpen && (
              <AiTutorDrawer
                open={aiOpen}
                onClose={() => setAiOpen(false)}
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                step={currentStep}
                codeLines={currentCodeLines}
              />
            )}

            <div className="tab-bar">
              <button
                type="button"
                className={`tab-btn ${beginnerRightTab === 'understand' ? 'tab-btn-active' : ''}`}
                onClick={() => setBeginnerRightTab('understand')}
              >
                变量与练习
              </button>
              <button
                type="button"
                className={`tab-btn ${beginnerRightTab === 'code' ? 'tab-btn-active' : ''}`}
                onClick={() => setBeginnerRightTab('code')}
              >
                对照代码
              </button>
              <button
                type="button"
                className={`tab-btn ${beginnerRightTab === 'experiment' ? 'tab-btn-active' : ''}`}
                onClick={() => setBeginnerRightTab('experiment')}
              >
                输入与反例
              </button>
            </div>

            {beginnerRightTab === 'understand' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <WatchAndStack section="all" bare />
                <div style={{ paddingTop: 14, borderTop: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                    <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>检验理解</strong>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {activeExercises.length} 题
                    </span>
                  </div>
                  <ExerciseOverlay
                    exercises={activeExercises}
                    currentStepIndex={currentIndex}
                    predictArmedExerciseId={armedExercise?.id ?? null}
                    onArmPredictMode={(ex) => setArmedExercise(ex)}
                    lastPredictTarget={predictClickTarget}
                    onClearPredictTarget={() => setPredictClickTarget(null)}
                    onCompletedLesson={() => updateLessonProgress(lesson.id, 'mastered', 100, currentIndex)}
                  />
                </div>
              </div>
            )}

            {beginnerRightTab === 'code' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                  高亮行与左侧图示当前步骤同步；可在上方切换语言或进入沙盒修改试运行。
                </div>
                <div className="card" style={{ padding: 10, height: 420 }}>
                  <CodeSyncPanel lessonId={lesson.id} currentInput={inputState} />
                </div>
              </div>
            )}

            {beginnerRightTab === 'experiment' && (
              <DataConfigurator
                lesson={lesson}
                currentInput={inputState}
                controls={controlState}
                faults={faultState}
                onApplyInput={(next) => {
                  setInputState(next);
                  rerunTracer(next, controlState, faultState);
                }}
                onChangeControl={handleControlChange}
                onToggleFault={handleFaultToggle}
              />
            )}
          </aside>
        </div>
      ) : (
        /* Pro Debug Mode: Precision 3-Column Engineering Workbench */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isDesktopWide
              ? '265px minmax(0, 1.38fr) minmax(350px, 0.95fr)'
              : 'minmax(0, 1.25fr) minmax(320px, 0.9fr)',
            gap: 16,
            alignItems: 'start',
          }}
        >
          {isDesktopWide && <div>{proLeftSidebar}</div>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {unifiedFigureBlock}

            {bottomMode === 'quiz' ? (
              <ExerciseOverlay
                exercises={activeExercises}
                currentStepIndex={currentIndex}
                predictArmedExerciseId={armedExercise?.id ?? null}
                onArmPredictMode={(ex) => setArmedExercise(ex)}
                lastPredictTarget={predictClickTarget}
                onClearPredictTarget={() => setPredictClickTarget(null)}
                onCompletedLesson={() => updateLessonProgress(lesson.id, 'mastered', 100, currentIndex)}
              />
            ) : (
              lesson.commonPitfalls.length > 0 && (
                <div
                  style={{
                    paddingLeft: 12,
                    borderLeft: '2px solid var(--border-strong)',
                    fontSize: 12.5,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.65,
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>常见误区：</strong>
                  {lesson.commonPitfalls.join('；')}
                </div>
              )
            )}

            {chapterFooter}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {aiOpen && (
              <AiTutorDrawer
                open={aiOpen}
                onClose={() => setAiOpen(false)}
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                step={currentStep}
                codeLines={currentCodeLines}
              />
            )}

            <div className="card" style={{ padding: '4px 12px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="tab-bar">
                <button
                  type="button"
                  className={`tab-btn ${rightTab === 'code' ? 'tab-btn-active' : ''}`}
                  onClick={() => setRightTab('code')}
                >
                  源码同步 (1)
                </button>
                <button
                  type="button"
                  className={`tab-btn ${rightTab === 'vars' ? 'tab-btn-active' : ''}`}
                  onClick={() => setRightTab('vars')}
                >
                  变量监视 (2)
                </button>
                <button
                  type="button"
                  className={`tab-btn ${rightTab === 'stack' ? 'tab-btn-active' : ''}`}
                  onClick={() => setRightTab('stack')}
                >
                  调用栈 ({currentStep?.callStack.length ?? 0}) (3)
                </button>
              </div>

              {rightTab === 'code' && (
                <div style={{ height: 340 }}>
                  <CodeSyncPanel lessonId={lesson.id} currentInput={inputState} />
                </div>
              )}
              {rightTab === 'vars' && <WatchAndStack section="vars" bare />}
              {rightTab === 'stack' && <WatchAndStack section="stack" bare />}
            </div>

            {isDesktopWide && rightTab === 'code' && <WatchAndStack section="all" />}
          </div>
        </div>
      )}
    </div>
  );
};
