import React from 'react';
import { Bookmark, Play, Trash2 } from 'lucide-react';
import { LESSONS } from '../../engine/tracers/index';
import { useAppStore } from '../../engine/appStore';
import { LanguageId } from '../../types/trace';

export const ProfilePage: React.FC = () => {
  const {
    profile,
    progressMap,
    bookmarks,
    wrongAnswers,
    setLanguage,
    setThemeMode,
    setColorblindMode,
    setDefaultSpeed,
    setPreferMajorSteps,
    openLesson,
    deleteBookmark,
  } = useAppStore();

  const masteredCount = Object.values(progressMap).filter((p) => p.status === 'mastered').length;
  const inProgressCount = Object.values(progressMap).filter((p) => p.status === 'in_progress').length;

  const firstRate =
    profile.predictFirstTryTotal > 0
      ? Math.round((profile.predictFirstTryCorrect / profile.predictFirstTryTotal) * 100)
      : 0;
  const secondRate =
    profile.predictSecondTryTotal > 0
      ? Math.round((profile.predictSecondTryCorrect / profile.predictSecondTryTotal) * 100)
      : 0;

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Section 9.1 Evaluation Metrics Dashboard */}
      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>学习成效与主动参与指标看板</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
          <div className="card" style={{ padding: 12, background: 'var(--bg-subtle)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>专题掌握度</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: 'var(--sem-done-text)' }}>
              {masteredCount} / {LESSONS.length}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>进行中 {inProgressCount} 个专题</div>
          </div>

          <div className="card" style={{ padding: 12, background: 'var(--bg-subtle)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>主动实验参与度</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: 'var(--sem-compare-text)' }}>
              {profile.customInputsCount + profile.stepBackwardCount}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              改输入 {profile.customInputsCount} 次 · 回退 {profile.stepBackwardCount} 次
            </div>
          </div>

          <div className="card" style={{ padding: 12, background: 'var(--bg-subtle)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>认知突破率（预测首次 vs 二次）</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 800, color: 'var(--sem-pivot-text)' }}>
              {firstRate}% → {secondRate}%
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>待复习错题 {wrongAnswers.length} 道</div>
          </div>

          <div className="card" style={{ padding: 12, background: 'var(--bg-subtle)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>收藏状态快照笔记</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 800 }}>{bookmarks.length}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>点击下方卡片可一键还原播放现场</div>
          </div>
        </div>
      </div>

      {/* Saved Frame Snapshot Bookmarks */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Bookmark size={18} color="var(--accent)" />
          <h2 style={{ margin: 0, fontSize: 18 }}>状态快照书签与个人笔记</h2>
        </div>

        {bookmarks.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            尚未收藏任何动画帧。在学习工作台顶部点击“保存这一帧到笔记”，即可连同输入数据、代码行与画布状态一起收藏！
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 10 }}>
            {bookmarks.map((b) => (
              <div key={b.id} className="card" style={{ padding: 12, background: 'var(--bg-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>{b.lessonTitle}</strong>
                  <span className="badge mono">第 {b.stepIndex + 1} 步</span>
                </div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{b.summaryText}</div>
                <div style={{ fontSize: 12 }}>{b.markdownNote}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => openLesson(b.lessonId, { stepIndex: b.stepIndex, input: b.inputSnapshot })}
                  >
                    <Play size={12} /> 恢复现场
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => deleteBookmark(b.id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Preferences */}
      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>学习偏好与无障碍设置</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>默认编程语言</label>
            <select
              value={profile.preferredLang}
              onChange={(e) => setLanguage(e.target.value as LanguageId)}
              style={{ width: '100%', padding: 7, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="cpp">C++（Hello 算法默认主线）</option>
              <option value="python">Python</option>
              <option value="java">Java</option>
              <option value="javascript">JavaScript</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>外观主题</label>
            <select
              value={profile.themeMode}
              onChange={(e) => setThemeMode(e.target.value as 'light' | 'dark')}
              style={{ width: '100%', padding: 7, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="light">浅色模式（护眼笔记风 #F8FAFC）</option>
              <option value="dark">深色模式（Deep Slate #0F172A）</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>默认播放倍速</label>
            <select
              value={profile.defaultSpeed}
              onChange={(e) => setDefaultSpeed(Number(e.target.value))}
              style={{ width: '100%', padding: 7, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
            >
              {[0.25, 0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>{s}x</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={profile.colorblindMode}
                onChange={(e) => setColorblindMode(e.target.checked)}
              />
              启用 Okabe-Ito 色盲友好安全色板
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={profile.preferMajorSteps}
                onChange={(e) => setPreferMajorSteps(e.target.checked)}
              />
              默认按“关键语义步”播放（跳过微步）
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
