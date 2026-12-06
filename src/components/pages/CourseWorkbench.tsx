import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  ChevronRight,
  Flag,
  Menu,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { LESSONS, STAGES, executeLessonTracer, getLessonById } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { evaluateConditionBreakpoint, usePlayerStore } from '../../engine/playerStore';
import { SceneCanvas } from '../renderers/SceneCanvas';
import { TimelineBar } from '../workbench/TimelineBar';
import { CodeSyncPanel } from '../workbench/CodeSyncPanel';
import { WatchAndStack } from '../workbench/WatchAndStack';
import { DataConfigurator } from '../workbench/DataConfigurator';
import { ExerciseOverlay } from '../workbench/ExerciseOverlay';
import { AiTutorDrawer } from '../workbench/AiTutorDrawer';
import { ExerciseItem } from '../../types/curriculum';

export const CourseWorkbench: React.FC = () => {
  const {
    activeLessonId,
    openLesson,
    pendingRestoreStepIndex,
    pendingRestoreInput,
    clearPendingRestore,
    profile,
    progressMap,
    updateLessonProgress,
    addBookmark,
    setShortcutModalOpen,
  } = useAppStore();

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

  const lesson = getLessonById(activeLessonId) ?? LESSONS[0];

  const [inputState, setInputState] = useState<Record<string, unknown>>(lesson.presets[0]?.input ?? {});
  const [controlState, setControlState] = useState<Record<string, unknown>>({});
  const [faultState, setFaultState] = useState<Record<string, boolean>>({});
  const [rightTab, setRightTab] = useState<'code' | 'vars' | 'stack'>('code');
  const [bottomMode, setBottomMode] = useState<'guide' | 'quiz'>('guide');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobilePaneTab, setMobilePaneTab] = useState<'code' | 'guide' | 'vars' | 'quiz'>('code');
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

  // Auto-play timer + conditional breakpoint (quizTrigger pause is unified in playerStore)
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
      if (!latest.pendingQuizTrigger && nextStep && conditionBreakpoint.trim() && evaluateConditionBreakpoint(conditionBreakpoint, nextStep)) {
        pause();
        setToastMsg(`命中条件断点 (${conditionBreakpoint})，已自动暂停！`);
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, speed, conditionBreakpoint, lesson.id]);

  // Unified handler for quiz triggers emitted by play / stepForward / nextSemanticStep
  useEffect(() => {
    if (!pendingQuizTrigger) return;
    const activeExList = dynamicExercises.length > 0 ? dynamicExercises : lesson.exercises;
    const ex = activeExList.find((e) => e.id === pendingQuizTrigger.exerciseId);
    if (ex) {
      setBottomMode('quiz');
      setMobilePaneTab('quiz');
      setArmedExercise(ex);
      setToastMsg(`🎯 触发预测挑战：${pendingQuizTrigger.prompt}`);
    }
    clearPendingQuizTrigger();
  }, [pendingQuizTrigger, dynamicExercises, lesson.exercises, clearPendingQuizTrigger]);

  // Global keyboard shortcuts (第 6.4 节)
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
      } else if (e.key === '2') {
        setRightTab('vars');
      } else if (e.key === '3') {
        setRightTab('stack');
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

  const isDesktopWide = windowWidth >= 1280;
  const isMobile = windowWidth < 768;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 3200);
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
    showToast('已保存当前帧快照到个人笔记！');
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
    showToast('已记录“这一步没看懂”反馈，可点击右侧 AI 助教获取详细数值解析。');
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
      showToast('该节点左右子节点均已存在或深度已达上限');
      return;
    }
    while (baseTree.length <= targetIdx) baseTree.push(null);
    baseTree[targetIdx] = targetIdx + 1;
    const nextInput = { ...inputState, tree: baseTree };
    setInputState(nextInput);
    rerunTracer(nextInput, controlState, faultState);
  };

  const activeExercises = dynamicExercises.length > 0 ? dynamicExercises : lesson.exercises;

  const leftSidebarContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="card" style={{ padding: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>章节与子专题微步导航</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
          {STAGES.map((st) => (
            <div key={st.id}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', padding: '2px 4px' }}>
                {st.title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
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
                          setMobileNavOpen(false);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '5px 8px',
                          borderRadius: 7,
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 12,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          background: active ? 'var(--accent)' : 'transparent',
                          color: active ? '#fff' : 'var(--text-primary)',
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        <span>
                          {l.title}
                          {l.isOptional ? ' *' : ''}
                        </span>
                        {mastered && <span>✓</span>}
                      </button>
                      {subControl?.options && (
                        <div style={{ paddingLeft: 12, marginTop: 2, marginBottom: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
                          {subControl.options.map((op) => {
                            const subActive = String(controlState[subControl.key] ?? subControl.defaultValue) === op.value;
                            return (
                              <button
                                key={op.value}
                                type="button"
                                onClick={() => {
                                  const next = { ...controlState, [subControl.key]: op.value };
                                  setControlState(next);
                                  rerunTracer(inputState, next, faultState);
                                }}
                                style={{
                                  textAlign: 'left',
                                  padding: '3px 7px',
                                  borderRadius: 5,
                                  border: 'none',
                                  cursor: 'pointer',
                                  fontSize: 11,
                                  background: subActive ? 'var(--sem-compare-bg)' : 'transparent',
                                  color: subActive ? 'var(--sem-compare-text)' : 'var(--text-secondary)',
                                  fontWeight: subActive ? 700 : 400,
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
        onChangeControl={(key, val) => {
          const next = { ...controlState, [key]: val };
          setControlState(next);
          rerunTracer(inputState, next, faultState);
        }}
        onToggleFault={(fid, val) => {
          const nextFaults = { ...faultState, [fid]: val };
          const nextControls =
            fid === 'forwardOrderBug' && val
              ? { ...controlState, dpStage: 'dp_1d' }
              : controlState;
          setFaultState(nextFaults);
          if (nextControls !== controlState) setControlState(nextControls);
          rerunTracer(inputState, nextControls, nextFaults);
        }}
      />
    </div>
  );

  const stageObj = STAGES.find((s) => s.id === lesson.stageId);

  return (
    <div style={{ maxWidth: 1580, margin: '0 auto', padding: isMobile ? 8 : 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Breadcrumb & Quick Actions Bar */}
      <div
        className="card"
        style={{
          padding: '8px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {!isDesktopWide && (
            <button type="button" className="btn btn-sm" onClick={() => setMobileNavOpen(true)}>
              <Menu size={14} /> 专题与输入
            </button>
          )}
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{stageObj?.title}</span>
          <ChevronRight size={13} color="var(--text-muted)" />
          <strong style={{ fontSize: 14 }}>{lesson.title}</strong>
          {lesson.isOptional && <span className="badge">*[选学/进阶视角]</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={handleSaveBookmark}>
            <BookmarkPlus size={13} /> 保存这一帧到笔记
          </button>
          <button
            type="button"
            className={`btn btn-sm ${bottomMode === 'quiz' ? 'btn-primary' : ''}`}
            onClick={() => setBottomMode((m) => (m === 'quiz' ? 'guide' : 'quiz'))}
          >
            <Target size={13} /> {bottomMode === 'quiz' ? '返回微讲解' : `随堂练习 (${activeExercises.length})`}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${aiOpen ? 'btn-primary' : ''}`}
            onClick={() => setAiOpen((o) => !o)}
          >
            <Sparkles size={13} /> AI 助教
          </button>
        </div>
      </div>

      {toastMsg && (
        <div
          style={{
            padding: '7px 12px',
            borderRadius: 8,
            background: 'var(--sem-done-bg)',
            border: '1px solid var(--sem-done-border)',
            color: 'var(--sem-done-text)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* Tablet / Mobile Drawer for Sidebar */}
      {mobileNavOpen && !isDesktopWide && (
        <div
          onClick={() => setMobileNavOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 60,
            display: 'flex',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 310,
              maxWidth: '88vw',
              height: '100%',
              background: 'var(--bg-app)',
              padding: 12,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong>目录与实验参数</strong>
              <button type="button" className="btn btn-sm" onClick={() => setMobileNavOpen(false)}>
                <X size={14} />
              </button>
            </div>
            {leftSidebarContent}
          </div>
        </div>
      )}

      {/* Main Responsive Workbench Layout (第 6.2 & 6.3 节) */}
      {isMobile ? (
        /* Mobile < 768px: 上半屏画布 + 控制条，下半屏 Tab 切换 */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <SceneCanvas
            step={currentStep}
            hoveredId={hoveredLogicalId}
            onHoverId={setHoveredLogicalId}
            showMemoryDrawer={showMemoryDrawer}
            supportsMemoryView={lesson.supportsMemoryView}
            onToggleMemory={() => toggleMemoryDrawer()}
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
          <TimelineBar />
          <div style={{ display: 'flex', gap: 4 }}>
            {(
              [
                { id: 'code', label: '同步代码' },
                { id: 'guide', label: '当前讲解' },
                { id: 'vars', label: '变量与栈' },
                { id: 'quiz', label: '练习' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`btn btn-sm ${mobilePaneTab === t.id ? 'btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setMobilePaneTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          {mobilePaneTab === 'code' && (
            <div className="card" style={{ padding: 10, height: 320 }}>
              <CodeSyncPanel lessonId={lesson.id} currentInput={inputState} />
            </div>
          )}
          {mobilePaneTab === 'guide' && (
            <div className="card" style={{ padding: 12, fontSize: 13 }}>
              <strong>当前步骤说明：</strong>
              <p style={{ margin: '6px 0' }}>{currentStep?.explanation}</p>
            </div>
          )}
          {mobilePaneTab === 'vars' && <WatchAndStack section="all" />}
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
        </div>
      ) : (
        /* Desktop >=1280px 三栏 / Tablet 768-1279px 两栏 */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isDesktopWide ? '265px minmax(0, 1.35fr) minmax(350px, 0.95fr)' : 'minmax(0, 1.25fr) minmax(320px, 0.9fr)',
            gap: 12,
            alignItems: 'start',
          }}
        >
          {isDesktopWide && <div>{leftSidebarContent}</div>}

          {/* Center Column: Canvas + Timeline + Micro Guide / Quiz */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <SceneCanvas
              step={currentStep}
              hoveredId={hoveredLogicalId}
              onHoverId={setHoveredLogicalId}
              showMemoryDrawer={showMemoryDrawer}
              supportsMemoryView={lesson.supportsMemoryView}
              onToggleMemory={() => toggleMemoryDrawer()}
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

            <TimelineBar />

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
              <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>当前步骤微讲解</strong>
                  <button type="button" className="btn btn-sm" onClick={handleReportUnclear}>
                    <Flag size={12} /> 这一步没看懂
                  </button>
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.55 }}>{currentStep?.explanation}</div>
                {lesson.commonPitfalls.length > 0 && (
                  <div style={{ padding: '7px 10px', borderRadius: 8, background: 'var(--bg-subtle)', fontSize: 12 }}>
                    <strong>初学者高频易错点：</strong>
                    {lesson.commonPitfalls.join(' · ')}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Code + Watch + Call Stack + AI Tutor */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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

            <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${rightTab === 'code' ? 'btn-primary' : ''}`}
                  onClick={() => setRightTab('code')}
                >
                  源码同步 (1)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${rightTab === 'vars' ? 'btn-primary' : ''}`}
                  onClick={() => setRightTab('vars')}
                >
                  变量监视 (2)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${rightTab === 'stack' ? 'btn-primary' : ''}`}
                  onClick={() => setRightTab('stack')}
                >
                  调用栈 ({currentStep?.callStack.length ?? 0}) (3)
                </button>
              </div>

              {rightTab === 'code' && (
                <div style={{ height: 330 }}>
                  <CodeSyncPanel lessonId={lesson.id} currentInput={inputState} />
                </div>
              )}
              {rightTab === 'vars' && <WatchAndStack section="vars" />}
              {rightTab === 'stack' && <WatchAndStack section="stack" />}
            </div>

            {isDesktopWide && rightTab === 'code' && <WatchAndStack section="all" />}
          </div>
        </div>
      )}
    </div>
  );
};
