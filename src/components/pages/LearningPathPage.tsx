import React, { useState } from 'react';
import { CheckCircle2, Clock, Lock, Sparkles } from 'lucide-react';
import { LESSONS, STAGES } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';

export const LearningPathPage: React.FC = () => {
  const { progressMap, openLesson } = useAppStore();
  const [hoveredLessonId, setHoveredLessonId] = useState<string | null>(null);

  const hoveredLesson = LESSONS.find((l) => l.id === hoveredLessonId);
  const prereqSet = new Set(hoveredLesson?.prerequisites ?? []);

  return (
    <div style={{ maxWidth: 1260, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>知识依赖图谱（DAG 学习路径）</h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
            悬停任意专题卡片可高亮其前置依赖链；标有 <span className="badge">*[选学/进阶]</span> 的底层与高阶平衡专题可按需展开探索。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge" style={{ borderColor: 'var(--sem-done-border)', color: 'var(--sem-done-text)' }}>✓ 已掌握</span>
          <span className="badge" style={{ borderColor: 'var(--sem-compare-border)', color: 'var(--sem-compare-text)' }}>● 学习中</span>
          <span className="badge" style={{ borderColor: 'var(--sem-pivot-border)', color: 'var(--sem-pivot-text)' }}>前置建议</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {STAGES.map((stage) => {
          const items = LESSONS.filter((l) => l.stageId === stage.id);
          return (
            <div key={stage.id} className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 15 }}>{stage.title}</strong>
                  <span className="badge">{stage.referenceChapters}</span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>建议时长：{stage.estimatedHours}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
                {items.map((l) => {
                  const prog = progressMap[l.id];
                  const status = prog?.status ?? 'not_started';
                  const prereqsMet = l.prerequisites.every((pid) => progressMap[pid]?.status === 'mastered');
                  const isPrereqHighlighted = prereqSet.has(l.id);
                  const isSelfHovered = hoveredLessonId === l.id;

                  return (
                    <div
                      key={l.id}
                      onMouseEnter={() => setHoveredLessonId(l.id)}
                      onMouseLeave={() => setHoveredLessonId(null)}
                      onClick={() => openLesson(l.id, { stepIndex: prog?.lastStepIndex ?? 0 })}
                      className="card"
                      style={{
                        padding: 12,
                        cursor: 'pointer',
                        borderWidth: isSelfHovered || isPrereqHighlighted ? 2 : 1,
                        borderColor: isPrereqHighlighted
                          ? 'var(--sem-pivot-border)'
                          : isSelfHovered
                          ? 'var(--accent)'
                          : status === 'mastered'
                          ? 'var(--sem-done-border)'
                          : status === 'in_progress'
                          ? 'var(--sem-compare-border)'
                          : 'var(--border-color)',
                        background: isPrereqHighlighted ? 'var(--sem-pivot-bg)' : 'var(--bg-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, marginBottom: 6 }}>
                        <strong style={{ fontSize: 13 }}>{l.title}</strong>
                        {status === 'mastered' ? (
                          <CheckCircle2 size={16} color="var(--sem-done-border)" />
                        ) : status === 'in_progress' ? (
                          <Clock size={15} color="var(--sem-compare-border)" />
                        ) : prereqsMet || l.prerequisites.length === 0 ? (
                          <Sparkles size={15} color="var(--accent)" />
                        ) : (
                          <Lock size={14} color="var(--text-muted)" />
                        )}
                      </div>
                      <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {l.summary}
                      </p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                        {l.isOptional ? (
                          <span className="badge" style={{ borderColor: 'var(--sem-pivot-border)', color: 'var(--sem-pivot-text)' }}>
                            *[选学/进阶]
                          </span>
                        ) : (
                          <span className="badge">核心必修</span>
                        )}
                        {l.prerequisites.length > 0 && (
                          <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            前置：{l.prerequisites.map((p) => LESSONS.find((x) => x.id === p)?.title.split(' ')[0]).join(', ')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
