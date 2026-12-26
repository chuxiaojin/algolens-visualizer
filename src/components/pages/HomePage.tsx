import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LESSONS, STAGES } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { runComplexityExperiment } from '../../engine/complexityRunner';
import { STARTER_TRACK_IDS, getBeginnerGuide } from '../../engine/beginnerGuides';

const STAGE_NUMERALS = ['一', '二', '三', '四', '五', '六', '七'];

export const HomePage: React.FC = () => {
  const {
    openLesson,
    setPage,
    learningMode,
    setLearningMode,
    progressMap,
    wrongAnswers,
    activeLessonId,
  } = useAppStore();

  const [demoSize, setDemoSize] = useState(2000);
  const [hideOptional, setHideOptional] = useState(learningMode === 'beginner');

  const masteredCount = Object.values(progressMap).filter((p) => p.status === 'mastered').length;
  const hasProgress = Object.keys(progressMap).length > 0;

  const lastVisited = useMemo(() => {
    const entries = Object.values(progressMap).sort(
      (a, b) => new Date(b.lastVisitedAt).getTime() - new Date(a.lastVisitedAt).getTime()
    );
    const id = entries[0]?.lessonId ?? activeLessonId;
    return {
      lesson: LESSONS.find((l) => l.id === id) ?? LESSONS[0],
      stepIndex: entries[0]?.lastStepIndex ?? 0,
    };
  }, [progressMap, activeLessonId]);

  const dailyBinary = useMemo(() => runComplexityExperiment('binary_search', demoSize, 'sorted'), [demoSize]);
  const dailyLinear = useMemo(() => runComplexityExperiment('linear_search', demoSize, 'reversed'), [demoSize]);
  const speedupRatio = Math.max(1, Math.round(dailyLinear.comparisons / Math.max(1, dailyBinary.comparisons)));

  const starterLessons = useMemo(
    () =>
      STARTER_TRACK_IDS.map((id) => LESSONS.find((l) => l.id === id)).filter(
        (l): l is NonNullable<typeof l> => Boolean(l)
      ),
    []
  );

  // Global sequential index for clean book-style numbering (01..21)
  const lessonIndexMap = useMemo(() => {
    const m = new Map<string, number>();
    LESSONS.forEach((l, i) => m.set(l.id, i + 1));
    return m;
  }, []);

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto', padding: '44px 24px 72px', display: 'flex', flexDirection: 'column', gap: 52 }}>
      {/* Editorial Masthead + Inline Figure 0 */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 40,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>
            交互式算法图解指南 · 全 {LESSONS.length} 节
          </div>

          <h1
            className="font-serif"
            style={{
              margin: 0,
              fontSize: 38,
              lineHeight: 1.22,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
            }}
          >
            数据结构与算法
          </h1>

          <p style={{ margin: 0, fontSize: 15.5, color: 'var(--text-secondary)', lineHeight: 1.8, maxWidth: '46ch' }}>
            把抽象的指针改接、递归调用栈、树旋转与状态转移表拆解成可暂停、可回退、可改数据的动态过程。每一节先从具体问题和直觉讲起，再逐步对应到真实代码。
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            {hasProgress ? (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => openLesson(lastVisited.lesson.id, { stepIndex: lastVisited.stepIndex })}
              >
                继续阅读：{lastVisited.lesson.title}
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  setLearningMode('beginner');
                  openLesson('02-1-iteration-vs-recursion', { stepIndex: 0 });
                }}
              >
                从第一节开始阅读
                <ArrowRight size={15} />
              </button>
            )}
            <button type="button" className="btn btn-lg" onClick={() => setPage('path')}>
              查看知识依赖图谱
            </button>
          </div>

          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
            当前视图为 <strong style={{ color: 'var(--text-primary)' }}>{learningMode === 'beginner' ? '阅读模式' : '调试模式'}</strong>
            {learningMode === 'beginner' ? (
              <>
                ，适合初次系统学习；已有基础可在右上角切至
                <button
                  type="button"
                  onClick={() => setLearningMode('pro')}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '0 4px',
                    color: 'var(--accent)',
                    cursor: 'pointer',
                    fontSize: 12.5,
                    textDecoration: 'underline',
                  }}
                >
                  调试模式
                </button>
                。
              </>
            ) : (
              <>
                ，展示完整三栏与断点控制；如需专注图解可切回
                <button
                  type="button"
                  onClick={() => setLearningMode('beginner')}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '0 4px',
                    color: 'var(--accent)',
                    cursor: 'pointer',
                    fontSize: 12.5,
                    textDecoration: 'underline',
                  }}
                >
                  阅读模式
                </button>
                。
              </>
            )}
          </div>
        </div>

        {/* Inline Interactive Figure (No heavy card chrome, textbook figure feel) */}
        <figure
          style={{
            margin: 0,
            padding: '20px 22px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              示例实验 · 查找效率差异
            </span>
            <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: 'var(--sem-done-text)' }}>
              步数相差约 {speedupRatio} 倍
            </span>
          </div>

          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            假设在一组已排好序的 <strong className="mono" style={{ color: 'var(--text-primary)' }}>{demoSize.toLocaleString()}</strong> 个数里查找目标：拖动下方滑块调整数据规模，对比逐个扫描与每次折半的比较次数。
          </p>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
              <span>数据规模 n</span>
              <span className="mono" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                n = {demoSize.toLocaleString()}
              </span>
            </div>
            <input
              aria-label="调整查找数据规模"
              type="range"
              min={100}
              max={10000}
              step={100}
              value={demoSize}
              onChange={(e) => setDemoSize(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--text-primary)', cursor: 'pointer' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                <span>二分查找 <span className="mono" style={{ color: 'var(--text-muted)' }}>O(log n)</span></span>
                <span className="mono" style={{ fontWeight: 600, color: 'var(--sem-done-text)' }}>
                  {dailyBinary.comparisons} 次比较
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 3, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(2, (dailyBinary.comparisons / Math.max(1, dailyLinear.comparisons)) * 100)}%`,
                    height: '100%',
                    background: 'var(--sem-done-border)',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                <span>顺序查找 <span className="mono" style={{ color: 'var(--text-muted)' }}>O(n)</span></span>
                <span className="mono" style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {dailyLinear.comparisons.toLocaleString()} 次比较
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-subtle)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '100%', background: 'var(--border-strong)' }} />
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 12,
              borderTop: '1px solid var(--border-color)',
              fontSize: 12,
              color: 'var(--text-muted)',
            }}
          >
            <span>进度 {masteredCount} / {LESSONS.length}{wrongAnswers.length > 0 ? ` · 错题 ${wrongAnswers.length}` : ''}</span>
            <button
              type="button"
              onClick={() => openLesson('10-1-binary-search')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--accent)',
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              前往 10.1 二分查找演示 <ArrowRight size={13} />
            </button>
          </div>
        </figure>
      </section>

      {/* Recommended First Four Lessons (Clean Hairline 4-Up Strip) */}
      <section style={{ borderTop: '1px solid var(--border-color)', paddingTop: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
          <div>
            <h2 className="font-serif" style={{ margin: 0, fontSize: 21, fontWeight: 700 }}>
              初次接触数据结构与算法？
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              如果不确定从哪里下手，可以先按顺序体验下面四节，它们涵盖了最核心的存储结构与算法直觉。
            </p>
          </div>
          {wrongAnswers.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={() => setPage('quiz')}>
              复盘待巩固错题 ({wrongAnswers.length})
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            borderTop: '1px solid var(--border-color)',
            borderLeft: '1px solid var(--border-color)',
          }}
        >
          {starterLessons.map((lesson, idx) => {
            const guide = getBeginnerGuide(lesson.id);
            const status = progressMap[lesson.id]?.status;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => openLesson(lesson.id)}
                style={{
                  textAlign: 'left',
                  padding: '18px 18px 20px',
                  background: 'var(--bg-surface)',
                  border: 'none',
                  borderRight: '1px solid var(--border-color)',
                  borderBottom: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                  transition: 'background-color 0.14s ease',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      STEP 0{idx + 1}
                    </span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      约 {guide.estimatedMinutes} 分钟
                    </span>
                  </div>
                  <strong style={{ fontSize: 14.5, lineHeight: 1.35 }}>{lesson.title}</strong>
                  <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {guide.tagline}
                  </span>
                </div>

                <div style={{ fontSize: 12, fontWeight: 500, color: status === 'mastered' ? 'var(--sem-done-text)' : 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {status === 'mastered' ? '已掌握' : status === 'in_progress' ? '继续阅读' : '开始学习'}
                  <ArrowRight size={12} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Book-Style Table of Contents */}
      <section style={{ borderTop: '1px solid var(--border-color)', paddingTop: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
          <div>
            <h2 className="font-serif" style={{ margin: 0, fontSize: 21, fontWeight: 700 }}>
              全书目录
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              共分七个阶段，按前置依赖循序编排；标有“选学”的章节涉及底层原理或进阶平衡结构，首轮学习可按需跳过。
            </p>
          </div>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 13,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={hideOptional}
              onChange={(e) => setHideOptional(e.target.checked)}
            />
            仅显示主线章节
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {STAGES.map((stage, stageIdx) => {
            const allStageLessons = LESSONS.filter((l) => l.stageId === stage.id);
            const stageLessons = hideOptional
              ? allStageLessons.filter((l) => !l.isOptional)
              : allStageLessons;
            const doneCount = allStageLessons.filter((l) => progressMap[l.id]?.status === 'mastered').length;

            return (
              <div key={stage.id}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingBottom: 8,
                    borderBottom: '1.5px solid var(--text-primary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      第{STAGE_NUMERALS[stageIdx] ?? stageIdx + 1}部分
                    </span>
                    <strong className="font-serif" style={{ fontSize: 16.5 }}>
                      {stage.title.replace(/^阶段\s*[\dA-Za-z]+：\s*/, '')}
                    </strong>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{stage.referenceChapters}</span>
                  </div>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {doneCount}/{allStageLessons.length} · {stage.estimatedHours}
                  </span>
                </div>

                <div>
                  {stageLessons.map((l) => {
                    const num = String(lessonIndexMap.get(l.id) ?? 0).padStart(2, '0');
                    const st = progressMap[l.id]?.status;
                    const g = getBeginnerGuide(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        className="toc-row"
                        onClick={() => openLesson(l.id)}
                      >
                        <span className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {num}
                        </span>
                        <span style={{ fontSize: 14, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <span>{l.title}</span>
                          {l.isOptional && (
                            <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>[选学]</span>
                          )}
                        </span>
                        <span className="toc-row-desc" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                          {g.tagline}
                        </span>
                        <span
                          className="mono"
                          style={{
                            fontSize: 11.5,
                            whiteSpace: 'nowrap',
                            color:
                              st === 'mastered'
                                ? 'var(--sem-done-text)'
                                : st === 'in_progress'
                                ? 'var(--accent)'
                                : 'var(--text-muted)',
                          }}
                        >
                          {st === 'mastered'
                            ? '已掌握'
                            : st === 'in_progress'
                            ? '进行中'
                            : `${g.estimatedMinutes} 分钟`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
