import React, { useState } from 'react';
import { LESSONS, STAGES } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { getBeginnerGuide } from '../../engine/beginnerGuides';

export const LearningPathPage: React.FC = () => {
  const { progressMap, openLesson, learningMode } = useAppStore();
  const [hoveredLessonId, setHoveredLessonId] = useState<string | null>(null);
  const [onlyCore, setOnlyCore] = useState(learningMode === 'beginner');

  const hoveredLesson = LESSONS.find((l) => l.id === hoveredLessonId);
  const prereqSet = new Set(hoveredLesson?.prerequisites ?? []);

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '36px 24px 64px', display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
          paddingBottom: 20,
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div>
          <h1 className="font-serif" style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>
            知识依赖图谱
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            自上而下按阶段学习即可。鼠标移到任意专题上，会高亮标出建议先掌握的前置章节。
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={onlyCore} onChange={(e) => setOnlyCore(e.target.checked)} />
            仅显示主线章节
          </label>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--sem-done-border)' }} />
            已掌握
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }} />
            进行中
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--sem-pivot-border)' }} />
            前置依赖
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        {STAGES.map((stage) => {
          const allItems = LESSONS.filter((l) => l.stageId === stage.id);
          const items = onlyCore ? allItems.filter((l) => !l.isOptional) : allItems;
          const doneCount = allItems.filter((l) => progressMap[l.id]?.status === 'mastered').length;

          return (
            <section key={stage.id}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 12,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <strong className="font-serif" style={{ fontSize: 16 }}>{stage.title}</strong>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{stage.referenceChapters}</span>
                </div>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  已完成 {doneCount}/{allItems.length} · 约 {stage.estimatedHours}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {items.map((l) => {
                  const guide = getBeginnerGuide(l.id);
                  const prog = progressMap[l.id];
                  const status = prog?.status ?? 'not_started';
                  const isPrereqHighlighted = prereqSet.has(l.id);
                  const isSelfHovered = hoveredLessonId === l.id;

                  return (
                    <button
                      key={l.id}
                      type="button"
                      onMouseEnter={() => setHoveredLessonId(l.id)}
                      onMouseLeave={() => setHoveredLessonId(null)}
                      onClick={() => openLesson(l.id, { stepIndex: prog?.lastStepIndex ?? 0 })}
                      style={{
                        textAlign: 'left',
                        padding: '14px 16px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        border: `1.5px solid ${
                          isPrereqHighlighted
                            ? 'var(--sem-pivot-border)'
                            : isSelfHovered
                            ? 'var(--text-primary)'
                            : 'var(--border-color)'
                        }`,
                        background: isPrereqHighlighted ? 'var(--sem-pivot-bg)' : 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                        transition: 'border-color 0.14s ease, background-color 0.14s ease',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <strong style={{ fontSize: 14, lineHeight: 1.35 }}>{l.title}</strong>
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              flexShrink: 0,
                              background:
                                status === 'mastered'
                                  ? 'var(--sem-done-border)'
                                  : status === 'in_progress'
                                  ? 'var(--accent)'
                                  : 'var(--border-strong)',
                            }}
                          />
                        </div>
                        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                          {guide.tagline}
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--text-muted)', paddingTop: 8, borderTop: '1px solid var(--border-color)' }}>
                        <span>
                          {l.isOptional ? '选学' : '主线'} · 约 {guide.estimatedMinutes} 分钟
                        </span>
                        {l.prerequisites.length > 0 && (
                          <span>
                            前置：{l.prerequisites.map((p) => LESSONS.find((x) => x.id === p)?.title.split(' ')[0]).join(', ')}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
