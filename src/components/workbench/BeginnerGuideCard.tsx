import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { BeginnerLessonGuide } from '../../engine/beginnerGuides';

interface BeginnerGuideCardProps {
  guide: BeginnerLessonGuide;
  lessonTitle: string;
  stageTitle?: string;
  lessonNumber?: string;
  isOptional?: boolean;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

const DIFF_TEXT: Record<1 | 2 | 3, string> = {
  1: '基础入门',
  2: '核心进阶',
  3: '综合挑战',
};

export const BeginnerGuideCard: React.FC<BeginnerGuideCardProps> = ({
  guide,
  lessonTitle,
  stageTitle,
  lessonNumber,
  isOptional,
  collapsed,
  onToggleCollapsed,
}) => {
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTerm(null);
  }, [guide.lessonId]);

  const activeGlossary = guide.glossary.find((g) => g.term === selectedTerm);

  return (
    <article style={{ paddingBottom: collapsed ? 14 : 20, borderBottom: '1px solid var(--border-color)' }}>
      {/* Editorial Chapter Heading */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {lessonNumber && <span>第 {lessonNumber} 节</span>}
            {stageTitle && <span>· {stageTitle.replace(/^阶段\s*[\dA-Za-z]+：\s*/, '')}</span>}
            <span>· {DIFF_TEXT[guide.difficulty]}</span>
            <span>· 约 {guide.estimatedMinutes} 分钟</span>
            {isOptional && <span>· 选学</span>}
          </div>
          <h1
            className="font-serif"
            style={{
              margin: 0,
              fontSize: 25,
              lineHeight: 1.3,
              fontWeight: 700,
              letterSpacing: '-0.015em',
              color: 'var(--text-primary)',
            }}
          >
            {lessonTitle}
          </h1>
          <p
            style={{
              margin: '8px 0 0',
              fontSize: 15,
              color: 'var(--text-secondary)',
              lineHeight: 1.7,
              maxWidth: '64ch',
            }}
          >
            {guide.guidingQuestion}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          style={{ marginTop: 2 }}
        >
          {collapsed ? (
            <>
              展开导言 <ChevronDown size={13} />
            </>
          ) : (
            <>
              收起导言 <ChevronUp size={13} />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: '72ch' }}>
          {/* Analogy Prose */}
          <div style={{ fontSize: 14.5, lineHeight: 1.8, color: 'var(--text-primary)' }}>
            <span style={{ fontWeight: 600 }}>{guide.analogyTitle}：</span>
            {guide.analogy} {guide.whyLearn}
          </div>

          {/* Numbered Core Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.02em' }}>
              核心思路
            </div>
            <ol
              style={{
                margin: 0,
                paddingLeft: 20,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                fontSize: 13.5,
                lineHeight: 1.7,
                color: 'var(--text-secondary)',
              }}
            >
              {guide.coreSteps.map((st, idx) => (
                <li key={idx}>{st}</li>
              ))}
            </ol>
          </div>

          {/* Watch-For Quiet Note */}
          <div
            style={{
              paddingLeft: 12,
              borderLeft: '2px solid var(--border-strong)',
              fontSize: 13.5,
              lineHeight: 1.65,
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)', fontWeight: 600 }}>观察要点：</strong>
            {guide.watchFor}
          </div>

          {/* Distill-style Inline Dotted Glossary */}
          {guide.glossary.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>术语注释（点击查看）：</span>
                {guide.glossary.map((g) => {
                  const active = selectedTerm === g.term;
                  return (
                    <button
                      key={g.term}
                      type="button"
                      className={`glossary-term ${active ? 'glossary-term-active' : ''}`}
                      onClick={() => setSelectedTerm(active ? null : g.term)}
                    >
                      {g.term}
                    </button>
                  );
                })}
              </div>

              {activeGlossary && (
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderLeft: '2px solid var(--accent)',
                    borderRadius: 6,
                    fontSize: 13.5,
                    lineHeight: 1.65,
                    color: 'var(--text-secondary)',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>{activeGlossary.term}</strong> — {activeGlossary.plain}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
};
