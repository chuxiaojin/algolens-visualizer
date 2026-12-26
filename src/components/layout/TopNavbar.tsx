import React from 'react';
import { HelpCircle, Moon, Sun, Eye } from 'lucide-react';
import { AppPage, useAppStore } from '../../engine/appStore';
import { LanguageId } from '../../types/trace';

const NAV_ITEMS: { id: AppPage; label: string }[] = [
  { id: 'home', label: '目录' },
  { id: 'workbench', label: '课程阅读' },
  { id: 'path', label: '知识图谱' },
  { id: 'lab', label: '复杂度实验' },
  { id: 'quiz', label: '练习本' },
  { id: 'profile', label: '进度与笔记' },
];

export const TopNavbar: React.FC = () => {
  const {
    currentPage,
    learningMode,
    setPage,
    setLearningMode,
    profile,
    setLanguage,
    toggleTheme,
    setColorblindMode,
    setShortcutModalOpen,
  } = useAppStore();

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        minHeight: 54,
        background: 'var(--bg-nav)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        borderBottom: '1px solid var(--border-color)',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        gap: 16,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setPage('home')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            cursor: 'pointer',
            background: 'none',
            border: 'none',
            padding: '10px 0',
            color: 'var(--text-primary)',
          }}
        >
          <span
            className="mono"
            style={{
              width: 26,
              height: 26,
              borderRadius: 5,
              background: 'var(--text-primary)',
              color: 'var(--bg-surface)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: '-0.03em',
            }}
          >
            AL
          </span>
          <span className="font-serif" style={{ fontWeight: 700, fontSize: 16, letterSpacing: '0.01em' }}>
            AlgoLens
          </span>
        </button>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link ${active ? 'nav-link-active' : ''}`}
                onClick={() => setPage(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', flexWrap: 'wrap' }}>
        <div
          className="segmented-control"
          role="group"
          aria-label="切换阅读或调试视角"
          title="阅读模式适合初次学习，以讲解与图解为主；调试模式展开全部参数、断点与沙盒"
        >
          <button
            type="button"
            className={`segmented-item ${learningMode === 'beginner' ? 'segmented-item-active' : ''}`}
            onClick={() => setLearningMode('beginner')}
          >
            阅读模式
          </button>
          <button
            type="button"
            className={`segmented-item ${learningMode === 'pro' ? 'segmented-item-active' : ''}`}
            onClick={() => setLearningMode('pro')}
          >
            调试模式
          </button>
        </div>

        <select
          aria-label="选择编程语言"
          value={profile.preferredLang}
          onChange={(e) => setLanguage(e.target.value as LanguageId)}
          style={{
            padding: '4px 8px',
            borderRadius: 6,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <option value="cpp">C++</option>
          <option value="python">Python</option>
          <option value="java">Java</option>
          <option value="javascript">JavaScript</option>
        </select>

        <button
          type="button"
          className={`btn btn-sm ${profile.colorblindMode ? 'btn-accent' : 'btn-ghost'}`}
          onClick={() => setColorblindMode(!profile.colorblindMode)}
          title="切换 Okabe-Ito 色盲友好配色与纹理"
        >
          <Eye size={14} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={toggleTheme}
          title="切换浅色 / 深色纸面"
        >
          {profile.themeMode === 'light' ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setShortcutModalOpen(true)}
          title="快捷键说明 (?)"
        >
          <HelpCircle size={14} />
        </button>
      </div>
    </header>
  );
};
