import React, { useState } from 'react';
import { ArrowUpRight, RotateCcw, Target } from 'lucide-react';
import { LESSONS } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { ExerciseOverlay } from '../workbench/ExerciseOverlay';

export const QuizHubPage: React.FC = () => {
  const { wrongAnswers, openLesson } = useAppStore();
  const [filterLesson, setFilterLesson] = useState<string>('all');

  const lessonsWithQuiz = LESSONS.filter((l) => l.exercises.length > 0);
  const shownLessons =
    filterLesson === 'all' ? lessonsWithQuiz : lessonsWithQuiz.filter((l) => l.id === filterLesson);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Wrong Answers & Spaced Repetition Review Queue */}
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <RotateCcw size={18} color="var(--sem-conflict-border)" />
            <h2 style={{ margin: 0, fontSize: 18 }}>错题本与薄弱点复盘（按遗忘曲线推荐）</h2>
          </div>
          <span className="badge mono">累计错题 {wrongAnswers.length} 道</span>
        </div>

        {wrongAnswers.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
            暂无错题记录！在“预测下一步”“代码填空”或下方测验中答错的题目会自动保存在此，并支持一键跳转恢复错题发生时的动画现场。
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 10 }}>
            {wrongAnswers.map((w) => (
              <div
                key={w.id}
                className="card"
                style={{
                  padding: 12,
                  borderColor: 'var(--sem-conflict-border)',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>{w.title}</strong>
                  <span className="badge mono" style={{ color: 'var(--sem-conflict-text)' }}>错 {w.wrongCount} 次</span>
                </div>
                <div style={{ fontSize: 12 }}>{w.prompt}</div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--sem-conflict-text)' }}>
                  你的作答：{w.userAnswer}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>解析：{w.explanation}</div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  style={{ marginTop: 4, width: 'fit-content' }}
                  onClick={() => openLesson(w.lessonId, { stepIndex: w.stepIndex })}
                >
                  恢复第 {w.stepIndex + 1} 步现场回顾 <ArrowUpRight size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Topic Quizzes */}
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={18} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: 18 }}>分专题交互练习库（概念辨析 / 填空 / 动手推演 / 画布预测）</h2>
          </div>
          <select
            value={filterLesson}
            onChange={(e) => setFilterLesson(e.target.value)}
            style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', color: 'var(--text-primary)', fontSize: 12 }}
          >
            <option value="all">全部专题 ({lessonsWithQuiz.length})</option>
            {lessonsWithQuiz.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {shownLessons.map((l) => (
            <div key={l.id} style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 14 }}>{l.title}</strong>
                <button type="button" className="btn btn-sm" onClick={() => openLesson(l.id)}>
                  前往画布实操 <ArrowUpRight size={12} />
                </button>
              </div>
              <ExerciseOverlay
                exercises={l.exercises}
                currentStepIndex={0}
                predictArmedExerciseId={null}
                onArmPredictMode={() => openLesson(l.id)}
                lastPredictTarget={null}
                onClearPredictTarget={() => {}}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
