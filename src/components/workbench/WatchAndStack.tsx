import React from 'react';
import { usePlayerStore } from '../../engine/playerStore';

export const WatchAndStack: React.FC<{ section?: 'all' | 'vars' | 'stack' }> = ({ section = 'all' }) => {
  const { steps, currentIndex, selectedStackFrameId, setSelectedStackFrameId } = usePlayerStore();
  const step = steps[currentIndex];
  const vars = step?.variables ?? [];
  const callStack = step?.callStack ?? [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {(section === 'all' || section === 'vars') && (
        <div className="card" style={{ padding: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <strong style={{ fontSize: 12 }}>实时变量监视 (Watch)</strong>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>变更闪烁 Diff</span>
          </div>
          {vars.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>当前步骤无变量变化</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {vars.map((v) => (
                <div
                  key={`${v.name}_${step?.stepId}`}
                  className={`mono ${v.changed ? 'diff-flash' : ''}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '4px 8px',
                    borderRadius: 6,
                    fontSize: 12,
                    background: v.changed ? 'var(--sem-swap-bg)' : 'var(--bg-subtle)',
                    border: v.changed ? '1px solid var(--sem-swap-border)' : '1px solid transparent',
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{v.name}</span>
                  <span>
                    {v.changed && v.prevValue !== undefined ? (
                      <>
                        <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', marginRight: 6 }}>
                          {v.prevValue}
                        </span>
                        <strong style={{ color: 'var(--sem-swap-text)' }}>→ {v.value}</strong>
                      </>
                    ) : (
                      <strong>{v.value}</strong>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(section === 'all' || section === 'stack') && (
        <div className="card" style={{ padding: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <strong style={{ fontSize: 12 }}>递归调用栈 (Call Stack)</strong>
            <span className="badge mono">深度 {callStack.length}</span>
          </div>
          {callStack.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>当前无活跃嵌套调用栈帧（迭代 / 平铺执行）</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 6 }}>
              {callStack.map((frame, idx) => {
                const isSelected = selectedStackFrameId === frame.id;
                const isTop = idx === callStack.length - 1;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setSelectedStackFrameId(isSelected ? null : frame.id)}
                    className="mono"
                    style={{
                      textAlign: 'left',
                      padding: '6px 9px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      border: `1.5px solid ${
                        isSelected ? 'var(--accent)' : isTop ? 'var(--sem-pivot-border)' : 'var(--border-color)'
                      }`,
                      background: isTop ? 'var(--sem-pivot-bg)' : 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700 }}>
                      <span>
                        #{idx} {frame.fnName}({frame.args})
                      </span>
                      <span style={{ color: isTop ? 'var(--sem-pivot-text)' : 'var(--text-muted)' }}>
                        {frame.status === 'running' ? '● 执行中' : '◌ 等待子调用'}
                      </span>
                    </div>
                    {frame.locals.length > 0 && (
                      <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 3 }}>
                        局部变量：{frame.locals.map((l) => `${l.name}=${l.value}`).join(', ')}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
