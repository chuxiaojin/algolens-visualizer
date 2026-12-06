import React from 'react';
import {
  BookOpen,
  Compass,
  FlaskConical,
  HelpCircle,
  Home,
  Moon,
  Sun,
  Target,
  User,
  Eye,
} from 'lucide-react';
import { AppPage, useAppStore } from '../../engine/appStore';
import { LanguageId } from '../../types/trace';

const NAV_ITEMS: { id: AppPage; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: '首页工作台', icon: <Home size={15} /> },
  { id: 'path', label: '学习路径图谱', icon: <Compass size={15} /> },
  { id: 'workbench', label: '学习工作台', icon: <BookOpen size={15} /> },
  { id: 'lab', label: '复杂度实验室', icon: <FlaskConical size={15} /> },
  { id: 'quiz', label: '练习与错题本', icon: <Target size={15} /> },
  { id: 'profile', label: '个人中心', icon: <User size={15} /> },
];

export const TopNavbar: React.FC = () => {
  const {
    currentPage,
    setPage,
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
        padding: '8px 16px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-color)',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div
          onClick={() => setPage('home')}
          style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #2563eb, #8b5cf6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            AL
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.1 }}>AlgoLens</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>算法可视实验室</div>
          </div>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : ''}`}
                onClick={() => setPage(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <select
          aria-label="选择编程语言"
          value={profile.preferredLang}
          onChange={(e) => setLanguage(e.target.value as LanguageId)}
          style={{
            padding: '4px 8px',
            borderRadius: 7,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <option value="cpp">C++ (默认)</option>
          <option value="python">Python</option>
          <option value="java">Java</option>
          <option value="javascript">JavaScript</option>
        </select>

        <button
          type="button"
          className={`btn btn-sm ${profile.colorblindMode ? 'btn-primary' : ''}`}
          onClick={() => setColorblindMode(!profile.colorblindMode)}
          title="切换 Okabe-Ito 色盲友好主题"
        >
          <Eye size={14} />
          <span style={{ fontSize: 11 }}>色盲友好</span>
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={toggleTheme}
          title="切换浅色 / 深色模式"
        >
          {profile.themeMode === 'light' ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setShortcutModalOpen(true)}
          title="键盘快捷键速查 (?)"
        >
          <HelpCircle size={14} />
          <span className="mono">?</span>
        </button>
      </div>
    </header>
  );
};
