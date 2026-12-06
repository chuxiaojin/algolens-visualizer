import React from 'react';
import { MemorySnapshot } from '../../types/trace';
import { SEMANTIC_STYLE_MAP } from './semantics';

interface MemoryDrawerProps {
  memory?: MemorySnapshot;
}

export const MemoryDrawer: React.FC<MemoryDrawerProps> = ({ memory }) => {
  if (!memory) {
    return (
      <div style={{ padding: 14, color: 'var(--text-muted)', fontSize: 12 }}>
        当前专题当前帧暂无底层内存快照数据（可在数组、链表、指针、递归与缓存专题中查看完整栈帧/堆区映射）。
      </div>
    );
  }

  return (
    <div style={{ padding: 12, borderTop: '1px solid var(--border-color)', background: 'var(--bg-subtle)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <strong style={{ fontSize: 13 }}>底层内存模型视角（Stack 栈帧 ↔ Heap 堆区）</strong>
        <span className="badge mono">Python Tutor 内存穿透视图</span>
      </div>

      {memory.danglingWarnings && memory.danglingWarnings.length > 0 && (
        <div
          style={{
            marginBottom: 10,
            padding: '6px 10px',
            borderRadius: 8,
            background: 'var(--sem-conflict-bg)',
            border: '1px dashed var(--sem-conflict-border)',
            color: 'var(--sem-conflict-text)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          ⚠ 内存警告：{memory.danglingWarnings.join('；')}
        </div>
      )}

      {memory.linearBlocks && memory.linearBlocks.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
            线性物理地址空间对比（连续内存 vs 堆离散分配）
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {memory.linearBlocks.map((blk) => {
              const spec = SEMANTIC_STYLE_MAP[blk.state];
              return (
                <div
                  key={blk.address}
                  className="mono"
                  style={{
                    padding: '5px 8px',
                    borderRadius: 7,
                    background: blk.kind === 'free' ? 'transparent' : spec.bg,
                    border: `1.5px ${blk.kind === 'free' ? 'dashed' : spec.borderStyle} ${spec.border}`,
                    minWidth: 74,
                  }}
                >
                  <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>{blk.address}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: spec.text }}>{blk.value}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-secondary)' }}>{blk.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        {/* Stack Area */}
        <div className="card" style={{ padding: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--sem-compare-text)' }}>
            栈区 (Stack Frames)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {memory.stackFrames.map((frame) => (
              <div
                key={frame.frameId}
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: 8,
                  padding: 8,
                  background: 'var(--bg-subtle)',
                }}
              >
                <div className="mono" style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                  {frame.title}
                </div>
                {frame.entries.map((entry) => (
                  <div
                    key={entry.name}
                    className="mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 11,
                      padding: '2px 4px',
                      borderRadius: 4,
                      color: entry.dangling ? 'var(--sem-conflict-text)' : 'var(--text-primary)',
                      background: entry.dangling ? 'var(--sem-conflict-bg)' : 'transparent',
                    }}
                  >
                    <span>{entry.name}</span>
                    <span>
                      {entry.value} {entry.pointsTo ? `⇢ ${entry.pointsTo}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Heap Area */}
        <div className="card" style={{ padding: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--sem-swap-text)' }}>
            堆区 (Heap Objects)
          </div>
          {memory.heapBlocks.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>当前无动态分配堆对象</div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {memory.heapBlocks.map((blk) => {
                const spec = SEMANTIC_STYLE_MAP[blk.state ?? 'default'];
                return (
                  <div
                    key={blk.id}
                    className={`mono ${blk.leaked ? 'sem-hatch-conflict' : ''}`}
                    style={{
                      borderRadius: 8,
                      padding: 8,
                      minWidth: 130,
                      background: spec.bg,
                      border: `1.5px ${blk.leaked ? 'dashed' : spec.borderStyle} ${
                        blk.leaked ? 'var(--sem-conflict-border)' : spec.border
                      }`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)' }}>
                      <span>{blk.label}</span>
                      <span>{blk.address}</span>
                    </div>
                    {blk.fields.map((f) => (
                      <div key={f.key} style={{ fontSize: 11, display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                        <span>{f.key}:</span>
                        <strong style={{ color: spec.text }}>{f.value}</strong>
                      </div>
                    ))}
                    {blk.leaked && (
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sem-conflict-text)', marginTop: 4 }}>
                        无指针可达 (泄漏)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
