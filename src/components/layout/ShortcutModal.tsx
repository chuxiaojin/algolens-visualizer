import React from 'react';
import { X } from 'lucide-react';
import { useAppStore } from '../../engine/appStore';

const SHORTCUTS = [
  { key: 'Space', desc: '播放 / 暂停动画' },
  { key: '← / →', desc: '单步后退 / 单步前进' },
  { key: 'Shift + ← / →', desc: '跳至上一个 / 下一个关键语义步（跳过索引自增）' },
  { key: 'Home / R', desc: '重置回到第 0 步初始状态' },
  { key: '[ / ]', desc: '降低 / 提高播放倍速' },
  { key: 'M', desc: '展开 / 收起底层内存视图（Stack / Heap）' },
  { key: '1 / 2 / 3', desc: '切换右侧面板 Tab（代码 / 变量 / 调用栈）' },
  { key: '?', desc: '打开 / 关闭本快捷键提示浮层' },
];

export const ShortcutModal: React.FC = () => {
  const { shortcutModalOpen, setShortcutModalOpen } = useAppStore();
  if (!shortcutModalOpen) return null;

  return (
    <div
      onClick={() => setShortcutModalOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 16,
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 480, padding: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>全局键盘快捷键速查</h3>
          <button type="button" className="btn btn-sm" onClick={() => setShortcutModalOpen(false)}>
            <X size={14} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {SHORTCUTS.map((s) => (
            <div
              key={s.key}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 10px',
                borderRadius: 8,
                background: 'var(--bg-subtle)',
              }}
            >
              <span style={{ fontSize: 13 }}>{s.desc}</span>
              <kbd
                className="mono"
                style={{
                  padding: '2px 8px',
                  borderRadius: 6,
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-surface)',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
