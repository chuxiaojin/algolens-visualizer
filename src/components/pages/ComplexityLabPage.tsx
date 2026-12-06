import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Flame } from 'lucide-react';
import {
  COMPLEXITY_ALGORITHMS,
  ComplexityAlgorithmId,
  InputDistribution,
  generateInputArray,
  sampleComplexityCurve,
} from '../../engine/complexityRunner';
import { executeLessonTracer } from '../../engine/tracers/index';

export const ComplexityLabPage: React.FC = () => {
  const [tab, setTab] = useState<'curve' | 'race'>('curve');
  const [nMax, setNMax] = useState(800);
  const [dist, setDist] = useState<InputDistribution>('random');
  const [logScale, setLogScale] = useState(false);
  const [selectedAlgs, setSelectedAlgs] = useState<ComplexityAlgorithmId[]>([
    'binary_search',
    'quick_sort',
    'merge_sort',
    'bubble_sort',
  ]);
  const [showRefs, setShowRefs] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const curves = useMemo(() => {
    return selectedAlgs.map((id) => ({
      info: COMPLEXITY_ALGORITHMS.find((a) => a.id === id)!,
      points: sampleComplexityCurve(id, nMax, dist),
    }));
  }, [selectedAlgs, nMax, dist]);

  useEffect(() => {
    if (tab !== 'curve') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 62;
    const padR = 24;
    const padT = 22;
    const padB = 36;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const allOps = curves.flatMap((c) => c.points.map((p) => p.totalOps));
    const maxOps = Math.max(10, ...allOps);
    const maxX = Math.max(10, ...curves.flatMap((c) => c.points.map((p) => p.n)));

    const mapX = (n: number) => padL + (n / maxX) * plotW;
    const mapY = (ops: number) => {
      if (logScale) {
        const val = Math.log10(Math.max(1, ops));
        const maxLog = Math.log10(Math.max(10, maxOps));
        return padT + plotH - (val / maxLog) * plotH;
      }
      return padT + plotH - (Math.min(ops, maxOps) / maxOps) * plotH;
    };

    // Grid & axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      const labelVal = logScale
        ? Math.round(Math.pow(10, (Math.log10(maxOps) * (4 - i)) / 4))
        : Math.round((maxOps * (4 - i)) / 4);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(labelVal), padL - 6, y + 4);
    }

    ctx.strokeStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();

    // Asymptotic reference curves (semi-transparent dashed)
    if (showRefs) {
      const refFuncs: { label: string; fn: (n: number) => number; color: string }[] = [
        { label: 'O(n log n)', fn: (n) => n * Math.log2(Math.max(2, n)), color: 'rgba(139,92,246,0.35)' },
        { label: 'O(n²)', fn: (n) => n * n * 0.25, color: 'rgba(239,68,68,0.28)' },
        { label: 'O(n)', fn: (n) => n, color: 'rgba(16,185,129,0.35)' },
      ];
      for (const rf of refFuncs) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = rf.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k <= 30; k++) {
          const n = Math.max(2, Math.round((maxX * k) / 30));
          const x = mapX(n);
          const y = Math.max(padT, mapY(rf.fn(n)));
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Actual measured curves
    for (const c of curves) {
      ctx.strokeStyle = c.info.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      c.points.forEach((pt, idx) => {
        const x = mapX(pt.n);
        const y = mapY(pt.totalOps);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      c.points.forEach((pt) => {
        ctx.fillStyle = c.info.color;
        ctx.beginPath();
        ctx.arc(mapX(pt.n), mapY(pt.totalOps), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText(`输入规模 n (最大 ${maxX})`, padL + plotW / 2, h - 10);
  }, [curves, tab, logScale, showRefs]);

  // Multi-Algorithm Sorting Race Mode
  const [raceAlgs, setRaceAlgs] = useState<string[]>(['bubble', 'insertion', 'quick', 'merge']);
  const [raceDist, setRaceDist] = useState<InputDistribution>('random');
  const [raceSize, setRaceSize] = useState(12);
  const [raceStep, setRaceStep] = useState(0);
  const [racePlaying, setRacePlaying] = useState(false);

  const raceData = useMemo(() => {
    const arr = generateInputArray(raceSize, raceDist);
    // Inject one duplicate pair for stability awareness
    if (arr.length >= 4) arr[arr.length - 1] = arr[1];
    return raceAlgs.map((alg) => {
      const trace = executeLessonTracer('11-1-ten-sorting-algorithms', { nums: arr }, { algorithm: alg }, {});
      return { alg, steps: trace.steps };
    });
  }, [raceAlgs, raceDist, raceSize]);

  const maxRaceSteps = Math.max(1, ...raceData.map((r) => r.steps.length));

  useEffect(() => {
    if (!racePlaying) return;
    const t = setInterval(() => {
      setRaceStep((s) => {
        if (s >= maxRaceSteps - 1) {
          setRacePlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 160);
    return () => clearInterval(t);
  }, [racePlaying, maxRaceSteps]);

  const toggleAlg = (id: ComplexityAlgorithmId) => {
    setSelectedAlgs((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const hasExp = selectedAlgs.includes('fib_recursive');

  return (
    <div style={{ maxWidth: 1260, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>复杂度实验室 & 多算法同台赛跑</h2>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
            真实运行统计比较、赋值与辅助空间开销，把大 O 符号变成可观测的实测曲线与排序竞速画布。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`btn btn-sm ${tab === 'curve' ? 'btn-primary' : ''}`} onClick={() => setTab('curve')}>
            实测增长曲线
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'race' ? 'btn-primary' : ''}`} onClick={() => setTab('race')}>
            多算法同台赛跑 (Race)
          </button>
        </div>
      </div>

      {tab === 'curve' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '300px minmax(0, 1fr)', gap: 14 }}>
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                <span>输入规模上限 n</span>
                <span className="mono">{nMax}</span>
              </div>
              <input
                type="range"
                min={20}
                max={2000}
                step={20}
                value={nMax}
                onChange={(e) => setNMax(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>输入数据分布</div>
              <select
                value={dist}
                onChange={(e) => setDist(e.target.value as InputDistribution)}
                style={{ width: '100%', padding: 6, borderRadius: 7, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
              >
                <option value="random">随机分布（平均情况）</option>
                <option value="sorted">完全有序（测试最好/快排退化）</option>
                <option value="reversed">完全逆序（测试最坏情况）</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} />
                对数坐标 (Log₁₀)
              </label>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                <input type="checkbox" checked={showRefs} onChange={(e) => setShowRefs(e.target.checked)} />
                叠加理论参考线
              </label>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>选择对比算法</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {COMPLEXITY_ALGORITHMS.map((alg) => {
                  const checked = selectedAlgs.includes(alg.id);
                  return (
                    <label key={alg.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, cursor: 'pointer' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input type="checkbox" checked={checked} onChange={() => toggleAlg(alg.id)} />
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: alg.color, display: 'inline-block' }} />
                        <span>{alg.name}</span>
                      </span>
                      <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{alg.timeClass}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {hasExp && (
              <div style={{ padding: 8, borderRadius: 8, background: 'var(--sem-conflict-bg)', border: '1px solid var(--sem-conflict-border)', color: 'var(--sem-conflict-text)', fontSize: 11 }}>
                <Flame size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                指数复杂度预警：暴力递归斐波那契已自动保护截断在 n ≤ 25，避免浏览器卡死！
              </div>
            )}
          </div>

          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <canvas ref={canvasRef} width={780} height={340} style={{ width: '100%', height: 320, background: 'var(--bg-subtle)', borderRadius: 10 }} />

            <div style={{ overflowX: 'auto' }}>
              <table className="mono" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: 'var(--bg-subtle)', textAlign: 'left' }}>
                    <th style={{ padding: 7 }}>算法</th>
                    <th style={{ padding: 7 }}>理论时间阶</th>
                    <th style={{ padding: 7 }}>最大测试 n</th>
                    <th style={{ padding: 7 }}>实测总操作次数</th>
                    <th style={{ padding: 7 }}>峰值辅助空间</th>
                    <th style={{ padding: 7 }}>实测耗时</th>
                  </tr>
                </thead>
                <tbody>
                  {curves.map((c) => {
                    const last = c.points[c.points.length - 1];
                    return (
                      <tr key={c.info.id} style={{ borderTop: '1px solid var(--border-color)' }}>
                        <td style={{ padding: 7, fontWeight: 700, color: c.info.color }}>{c.info.name}</td>
                        <td style={{ padding: 7 }}>{c.info.timeClass}</td>
                        <td style={{ padding: 7 }}>{last?.n ?? 0}</td>
                        <td style={{ padding: 7 }}>{last?.totalOps.toLocaleString() ?? 0}</td>
                        <td style={{ padding: 7 }}>{last?.peakAuxSpace ?? 0} 单元</td>
                        <td style={{ padding: 7 }}>{last?.durationMs ?? 0} ms</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Race Mode */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  if (raceStep >= maxRaceSteps - 1) setRaceStep(0);
                  setRacePlaying((p) => !p);
                }}
              >
                {racePlaying ? <Pause size={14} /> : <Play size={14} />}
                {racePlaying ? '暂停竞赛' : '同时开跑'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setRacePlaying(false);
                  setRaceStep(0);
                }}
              >
                <RotateCcw size={13} /> 重置
              </button>
              <select
                value={raceDist}
                onChange={(e) => {
                  setRaceDist(e.target.value as InputDistribution);
                  setRaceStep(0);
                  setRacePlaying(false);
                }}
                style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', color: 'var(--text-primary)', fontSize: 12 }}
              >
                <option value="random">随机乱序</option>
                <option value="sorted">基本有序（插入排序极快！）</option>
                <option value="reversed">完全逆序（冒泡/快排测试）</option>
              </select>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                数组长度 n={raceSize}
                <input
                  type="range"
                  min={6}
                  max={18}
                  value={raceSize}
                  onChange={(e) => {
                    setRaceSize(Number(e.target.value));
                    setRaceStep(0);
                    setRacePlaying(false);
                  }}
                />
              </label>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['bubble', 'selection', 'insertion', 'quick', 'merge', 'heap'].map((alg) => (
                <button
                  key={alg}
                  type="button"
                  className={`btn btn-sm ${raceAlgs.includes(alg) ? 'btn-primary' : ''}`}
                  onClick={() => {
                    setRaceAlgs((prev) =>
                      prev.includes(alg) ? (prev.length > 2 ? prev.filter((x) => x !== alg) : prev) : prev.length < 4 ? [...prev, alg] : prev
                    );
                    setRaceStep(0);
                  }}
                >
                  {alg}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {raceData.map((r) => {
              const curIdx = Math.min(raceStep, r.steps.length - 1);
              const st = r.steps[curIdx];
              const scene = st?.scenes[0];
              const items = scene?.kind === 'array' ? scene.items : [];
              const maxV = Math.max(1, ...items.map((it) => Number(it.value) || 1));
              const finished = raceStep >= r.steps.length - 1;
              const pct = Math.round(((curIdx + 1) / Math.max(1, r.steps.length)) * 100);
              return (
                <div key={r.alg} className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong className="mono" style={{ fontSize: 14 }}>{r.alg.toUpperCase()} 排序</strong>
                    <span className="badge mono" style={{ borderColor: finished ? 'var(--sem-done-border)' : undefined, color: finished ? 'var(--sem-done-text)' : undefined }}>
                      {finished ? `✓ 已完成 (${r.steps.length}步)` : `${pct}% (${curIdx + 1}/${r.steps.length})`}
                    </span>
                  </div>
                  <div style={{ height: 110, display: 'flex', alignItems: 'flex-end', gap: 3, background: 'var(--bg-subtle)', padding: 8, borderRadius: 8 }}>
                    {items.map((it) => (
                      <div
                        key={it.id}
                        style={{
                          flex: 1,
                          height: `${Math.max(12, Math.round((Number(it.value) / maxV) * 90))}%`,
                          borderRadius: '3px 3px 0 0',
                          background:
                            it.state === 'done'
                              ? 'var(--sem-done-border)'
                              : it.state === 'swap'
                              ? 'var(--sem-swap-border)'
                              : it.state === 'compare'
                              ? 'var(--sem-compare-border)'
                              : 'var(--border-strong)',
                        }}
                      />
                    ))}
                  </div>
                  <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)' }}>
                    <span>比较: {st?.metrics.comparisons ?? 0}</span>
                    <span>写/换: {st?.metrics.swapsOrWrites ?? 0}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
