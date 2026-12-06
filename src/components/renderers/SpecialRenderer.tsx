import React from 'react';
import { SpecialScene } from '../../types/trace';

interface SpecialRendererProps {
  scene: SpecialScene;
}

export const SpecialRenderer: React.FC<SpecialRendererProps> = ({ scene }) => {
  const p = scene.payload;

  if (scene.variant === 'binary_encoding') {
    const bits = (p.bits as { sign: string; body: string[]; label: string }[]) ?? [];
    const decimal = p.decimal as number;
    return (
      <div style={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
          <strong style={{ fontSize: 13 }}>{scene.title}</strong>
          <span className="badge mono">十进制 = {decimal} (8-bit 有符号)</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {bits.map((row, idx) => (
            <div key={idx} className="card" style={{ padding: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>{row.label}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <div
                  className="mono"
                  style={{
                    width: 34,
                    height: 36,
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--sem-pivot-bg)',
                    border: '2px solid var(--sem-pivot-border)',
                    color: 'var(--sem-pivot-text)',
                    fontWeight: 700,
                  }}
                >
                  <span style={{ fontSize: 14 }}>{row.sign}</span>
                  <span style={{ fontSize: 8 }}>符号</span>
                </div>
                {row.body.map((b, bIdx) => (
                  <div
                    key={bIdx}
                    className="mono"
                    style={{
                      width: 30,
                      height: 36,
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'var(--sem-compare-bg)',
                      border: '1px solid var(--sem-compare-border)',
                      color: 'var(--sem-compare-text)',
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                  >
                    {b}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (scene.variant === 'utf8_encoding') {
    const chars = (p.chars as { ch: string; codePoint: string; template: string; bytes: string[] }[]) ?? [];
    return (
      <div style={{ padding: 12 }}>
        <strong style={{ fontSize: 13, display: 'block', marginBottom: 10 }}>{scene.title}</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {chars.map((item, idx) => (
            <div key={idx} className="card" style={{ padding: 10, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 48, textAlign: 'center', fontSize: 22, fontWeight: 700 }}>{item.ch}</div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--sem-pivot-text)', fontWeight: 700 }}>{item.codePoint}</div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>模板: {item.template}</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {item.bytes.map((by, bi) => (
                  <span key={bi} className="badge mono" style={{ background: 'var(--sem-done-bg)', borderColor: 'var(--sem-done-border)', color: 'var(--sem-done-text)' }}>
                    {by}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (scene.variant === 'cpu_cache') {
    const cacheLine = (p.cacheLine as string[]) ?? [];
    const memoryBlocks = (p.memoryBlocks as { addr: string; val: string; active?: boolean }[]) ?? [];
    const status = (p.status as 'hit' | 'miss' | 'idle') ?? 'idle';
    const hitRate = (p.hitRate as string) ?? '0%';
    return (
      <div style={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
          <strong style={{ fontSize: 13 }}>{scene.title}</strong>
          <span
            className="badge mono"
            style={{
              background: status === 'hit' ? 'var(--sem-done-bg)' : status === 'miss' ? 'var(--sem-swap-bg)' : 'var(--bg-subtle)',
              borderColor: status === 'hit' ? 'var(--sem-done-border)' : status === 'miss' ? 'var(--sem-swap-border)' : 'var(--border-color)',
              color: status === 'hit' ? 'var(--sem-done-text)' : status === 'miss' ? 'var(--sem-swap-text)' : 'var(--text-secondary)',
            }}
          >
            {status === 'hit' ? 'L1 CACHE HIT!' : status === 'miss' ? 'CACHE MISS (主存预取4字)' : '等待访存'} · 命中率 {hitRate}
          </span>
        </div>
        <div className="card" style={{ padding: 10, marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6 }}>L1 Cache 缓存行（每次预取 4 个连续字长）</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {cacheLine.map((c, idx) => (
              <div
                key={idx}
                className="mono"
                style={{
                  flex: 1,
                  padding: '8px 6px',
                  borderRadius: 8,
                  textAlign: 'center',
                  fontWeight: 700,
                  background: status === 'hit' ? 'var(--sem-done-bg)' : 'var(--sem-compare-bg)',
                  border: `1.5px solid ${status === 'hit' ? 'var(--sem-done-border)' : 'var(--sem-compare-border)'}`,
                }}
              >
                {c}
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6 }}>物理内存布局</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {memoryBlocks.map((blk) => (
            <div
              key={blk.addr}
              className="mono"
              style={{
                padding: '5px 8px',
                borderRadius: 6,
                background: blk.active ? 'var(--sem-swap-bg)' : 'var(--bg-subtle)',
                border: `1.5px solid ${blk.active ? 'var(--sem-swap-border)' : 'var(--border-color)'}`,
                fontSize: 11,
              }}
            >
              <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>{blk.addr}</div>
              <strong>{blk.val}</strong>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (scene.variant === 'hanoi') {
    const pegs = (p.pegs as { name: string; disks: number[] }[]) ?? [];
    const maxDisk = (p.maxDisk as number) ?? 3;
    return (
      <div style={{ padding: 12 }}>
        <strong style={{ fontSize: 13, display: 'block', marginBottom: 10 }}>{scene.title}</strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, height: 185, alignItems: 'end' }}>
          {pegs.map((peg) => (
            <div key={peg.name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }}>
              <div style={{ position: 'absolute', bottom: 26, width: 6, height: 130, background: 'var(--border-strong)', borderRadius: 3 }} />
              <div style={{ display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: 4, zIndex: 1, marginBottom: 4 }}>
                {peg.disks.map((d) => (
                  <div
                    key={d}
                    className="mono"
                    style={{
                      width: `${34 + (d / Math.max(1, maxDisk)) * 62}%`,
                      minWidth: 34,
                      height: 22,
                      borderRadius: 6,
                      background: 'var(--sem-compare-bg)',
                      border: '2px solid var(--sem-compare-border)',
                      color: 'var(--sem-compare-text)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {d}
                  </div>
                ))}
              </div>
              <div style={{ width: '90%', height: 6, background: 'var(--text-secondary)', borderRadius: 3 }} />
              <span className="mono" style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{peg.name}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (scene.variant === 'water_container') {
    const heights = (p.heights as number[]) ?? [];
    const left = (p.left as number) ?? 0;
    const right = (p.right as number) ?? Math.max(0, heights.length - 1);
    const maxArea = (p.maxArea as number) ?? 0;
    const curArea = (p.curArea as number) ?? 0;
    const maxH = Math.max(1, ...heights);
    const waterH = Math.min(heights[left] ?? 0, heights[right] ?? 0);
    return (
      <div style={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <strong style={{ fontSize: 13 }}>{scene.title}</strong>
          <span className="badge mono">当前面积={curArea} · 历史最大={maxArea}</span>
        </div>
        <div style={{ position: 'relative', height: 170, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', background: 'var(--bg-subtle)', borderRadius: 10, padding: '16px 12px 24px' }}>
          {heights.map((h, idx) => {
            const isPtr = idx === left || idx === right;
            const inWater = idx >= left && idx <= right;
            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, height: '100%', justifyContent: 'flex-end', position: 'relative' }}>
                {inWater && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      left: idx === left ? '50%' : 0,
                      right: idx === right ? '50%' : 0,
                      height: `${(waterH / maxH) * 100}%`,
                      background: 'rgba(59, 130, 246, 0.18)',
                    }}
                  />
                )}
                <div
                  style={{
                    width: 8,
                    height: `${(h / maxH) * 100}%`,
                    background: isPtr ? 'var(--sem-swap-border)' : 'var(--border-strong)',
                    borderRadius: 4,
                    zIndex: 2,
                  }}
                />
                <span className="mono" style={{ position: 'absolute', bottom: -20, fontSize: 10 }}>
                  {h}
                  {idx === left ? '(i)' : idx === right ? '(j)' : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // fractional_knapsack
  const bars = (p.items as { name: string; weight: number; value: number; ratio: number; takenFraction: number }[]) ?? [];
  const cap = (p.capacity as number) ?? 50;
  const used = (p.usedWeight as number) ?? 0;
  return (
    <div style={{ padding: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <strong style={{ fontSize: 13 }}>{scene.title}</strong>
        <span className="badge mono">背包已用 {used.toFixed(1)} / {cap}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {bars.map((item) => (
          <div key={item.name} className="card" style={{ padding: 8 }}>
            <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
              <strong>{item.name} (重{item.weight}, 价{item.value}, 性价比 {item.ratio.toFixed(2)})</strong>
              <span>装入 {Math.round(item.takenFraction * 100)}%</span>
            </div>
            <div style={{ height: 14, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
              <div style={{ width: `${item.takenFraction * 100}%`, height: '100%', background: item.takenFraction === 1 ? 'var(--sem-done-border)' : 'var(--sem-swap-border)' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
