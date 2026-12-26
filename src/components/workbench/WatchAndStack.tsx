import React from 'react';
import { usePlayerStore } from '../../engine/playerStore';
import { useAppStore } from '../../engine/appStore';

export const WatchAndStack: React.FC<{ section?: 'all' | 'vars' | 'stack'; bare?: boolean }> = ({
  section = 'all',
  bare = false,
}) => {
  const { steps, currentIndex, selectedStackFrameId, setSelectedStackFrameId } = usePlayerStore();
  const { learningMode } = useAppStore();
  const isBeginner = learningMode === 'beginner';

  const step = steps[currentIndex];
  const vars = step?.variables ?? [];
  const callStack = step?.callStack ?? [];

  const wrapperClass = bare ? '' : 'card';
  const wrapperStyle = bare ? { padding: '4px 0' } : { padding: 12 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {(section === 'all' || section === 'vars') && (
        <div className={wrapperClass} style={wrapperStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
              {isBeginner ? '当前变量' : '实时变量监视 (Watch)'}
            </strong>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>橙色标注本步变动</span>
          </div>
          {vars.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>本步暂无变量更新</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--border-color)' }}>
              {vars.map((v) => (
                <div
                  key={`${v.name}_${step?.stepId}`}
                  className={`mono ${v.changed ? 'diff-flash' : ''}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 6px',
                    borderBottom: '1px solid var(--border-color)',
                    fontSize: 12.5,
                    background: v.changed ? 'var(--sem-swap-bg)' : 'transparent',
                  }}
                >
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{v.name}</span>
                  <span>
                    {v.changed && v.prevValue !== undefined ? (
                      <>
                        <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', marginRight: 6 }}>
                          {v.prevValue}
                        </span>
                        <strong style={{ color: 'var(--sem-swap-text)' }}>→ {v.value}</strong>
                      </>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)' }}>{v.value}</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(section === 'all' || section === 'stack') && (!isBeginner || callStack.length > 0) && (
        <div className={wrapperClass} style={wrapperStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
            <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
              {isBeginner ? '调用栈' : '递归调用栈 (Call Stack)'}
            </strong>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              深度 {callStack.length}
            </span>
          </div>
          {isBeginner && callStack.length > 0 && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, lineHeight: 1.5 }}>
              最上方为当前正在执行的函数调用，下方各层等待其返回结果。
            </div>
          )}
          {callStack.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>当前无嵌套调用栈帧（迭代执行）</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 5 }}>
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
                      padding: '7px 10px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      border: `1px solid ${
                        isSelected ? 'var(--accent)' : isTop ? 'var(--sem-pivot-border)' : 'var(--border-color)'
                      }`,
                      background: isTop ? 'var(--sem-pivot-bg)' : 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 600 }}>
                      <span>
                        #{idx + 1} {frame.fnName}({frame.args})
                      </span>
                      <span style={{ color: isTop ? 'var(--sem-pivot-text)' : 'var(--text-muted)', fontWeight: 400 }}>
                        {frame.status === 'running' ? '执行中' : '等待返回'}
                      </span>
                    </div>
                    {frame.locals.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3 }}>
                        {frame.locals.map((l) => `${l.name}=${l.value}`).join(', ')}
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
