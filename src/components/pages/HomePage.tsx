import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, Compass, FlaskConical, PlayCircle, Sparkles, Target } from 'lucide-react';
import { LESSONS, STAGES } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { runComplexityExperiment } from '../../engine/complexityRunner';

export const HomePage: React.FC = () => {
  const { openLesson, setPage, progressMap, wrongAnswers, activeLessonId } = useAppStore();

  const masteredCount = Object.values(progressMap).filter((p) => p.status === 'mastered').length;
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

  const dailyBinary = useMemo(() => runComplexityExperiment('binary_search', 2000, 'sorted'), []);
  const dailyLinear = useMemo(() => runComplexityExperiment('linear_search', 2000, 'random'), []);

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero + Resume Card */}
      <div
        className="card"
        style={{
          padding: 24,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 20,
          background: 'linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-subtle) 100%)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="badge" style={{ width: 'fit-content', color: 'var(--accent)', borderColor: 'var(--accent)' }}>
            <Sparkles size={12} /> 代码 — 内存 — 状态机三联同步
          </span>
          <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.25 }}>
            AlgoLens（算法可视实验室）
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            把抽象的指针改接、递归调用栈、哈希 Rehash、AVL 旋转与 0-1 背包状态转移表转化为可暂停、可回退、可破坏实验的动态模型。
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openLesson(lastVisited.lesson.id, { stepIndex: lastVisited.stepIndex })}
            >
              <PlayCircle size={16} />
              继续学习：{lastVisited.lesson.title}
            </button>
            <button type="button" className="btn" onClick={() => setPage('path')}>
              <Compass size={16} />
              浏览六阶段图谱
            </button>
            <button type="button" className="btn" onClick={() => setPage('lab')}>
              <FlaskConical size={16} />
              进入复杂度实验室
            </button>
          </div>
        </div>

        {/* Daily Intuitive Comparison Widget */}
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 14 }}>⚡ 今日直观对比：规模 n = 2,000 查找实测</strong>
            <span className="badge">O(log n) vs O(n)</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>
              <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span>二分查找（Binary Search）</span>
                <strong style={{ color: 'var(--sem-done-text)' }}>{dailyBinary.comparisons} 次比较</strong>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: 'var(--bg-subtle)' }}>
                <div
                  style={{
                    width: `${Math.max(3, (dailyBinary.comparisons / Math.max(1, dailyLinear.comparisons)) * 100)}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: 'var(--sem-done-border)',
                  }}
                />
              </div>
            </div>
            <div>
              <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span>线性查找（Linear Search）</span>
                <strong style={{ color: 'var(--sem-conflict-text)' }}>{dailyLinear.comparisons} 次比较</strong>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: 'var(--bg-subtle)' }}>
                <div style={{ width: '100%', height: '100%', borderRadius: 999, background: 'var(--sem-conflict-border)' }} />
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
            <span>已掌握 {masteredCount} / {LESSONS.length} 个专题 · 待复习错题 {wrongAnswers.length} 道</span>
            <button type="button" className="btn btn-sm" onClick={() => openLesson('10-1-binary-search')}>
              去实操二分 <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* Six Stages Overview */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>六阶段系统课程地图（覆盖全书第 1–15 章）</h2>
          {wrongAnswers.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={() => setPage('quiz')}>
              <Target size={13} /> 立即复盘 {wrongAnswers.length} 道错题
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
          {STAGES.map((stage) => {
            const stageLessons = LESSONS.filter((l) => l.stageId === stage.id);
            const doneCount = stageLessons.filter((l) => progressMap[l.id]?.status === 'mastered').length;
            return (
              <div key={stage.id} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge">{stage.referenceChapters}</span>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {stage.estimatedHours} · {doneCount}/{stageLessons.length} 已掌握
                  </span>
                </div>
                <strong style={{ fontSize: 15 }}>{stage.title}</strong>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {stage.description}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                  {stageLessons.map((l) => {
                    const st = progressMap[l.id]?.status;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        className="btn btn-sm"
                        style={{ justifyContent: 'space-between' }}
                        onClick={() => openLesson(l.id)}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, textAlign: 'left' }}>
                          <BookOpen size={12} />
                          {l.title}
                          {l.isOptional && <span className="badge" style={{ fontSize: 9 }}>选学</span>}
                        </span>
                        <span style={{ fontSize: 11, color: st === 'mastered' ? 'var(--sem-done-text)' : 'var(--text-muted)' }}>
                          {st === 'mastered' ? '✓ 已掌握' : st === 'in_progress' ? '● 学习中' : '开始'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
