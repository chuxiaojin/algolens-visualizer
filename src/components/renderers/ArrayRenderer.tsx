import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrayScene } from '../../types/trace';
import { SEMANTIC_STYLE_MAP } from './semantics';

interface ArrayRendererProps {
  scene: ArrayScene;
  hoveredId: string | null;
  onHoverId: (id: string | null) => void;
  predictMode?: boolean;
  onPredictClick?: (targetId: string) => void;
  swapManipulationSelected?: string[];
  onManipulationSelect?: (targetId: string) => void;
  highlightRange?: [number, number];
}

export const ArrayRenderer: React.FC<ArrayRendererProps> = ({
  scene,
  hoveredId,
  onHoverId,
  predictMode,
  onPredictClick,
  swapManipulationSelected,
  onManipulationSelect,
  highlightRange,
}) => {
  const [viewSwitch, setViewSwitch] = useState<'auto' | 'boxes' | 'bars' | 'dual'>('auto');
  const effectiveMode =
    viewSwitch === 'auto' ? scene.displayMode ?? 'boxes' : viewSwitch;

  const numericVals = scene.items.map((it) =>
    typeof it.value === 'number' ? Math.abs(it.value) : 10
  );
  const maxVal = Math.max(1, ...numericVals);

  if (scene.displayMode === 'circular' && scene.circularMeta) {
    const { capacity, front, rear, size } = scene.circularMeta;
    const cx = 170;
    const cy = 140;
    const radius = 92;
    return (
      <div style={{ padding: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <strong style={{ fontSize: 13 }}>{scene.title}</strong>
          <span className="badge mono">
            front={front} · rear={rear} · size={size}/{capacity}
          </span>
        </div>
        <svg viewBox="0 0 340 280" style={{ width: '100%', maxWidth: 420, height: 260, display: 'block', margin: '0 auto' }}>
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="var(--border-color)" strokeWidth={1.5} strokeDasharray="4 4" />
          {scene.items.map((item, idx) => {
            const angle = (idx / Math.max(1, capacity)) * Math.PI * 2 - Math.PI / 2;
            const x = cx + Math.cos(angle) * radius;
            const y = cy + Math.sin(angle) * radius;
            const spec = SEMANTIC_STYLE_MAP[item.state];
            const isFront = idx === front;
            const isRear = idx === rear;
            return (
              <g key={item.id}>
                <circle
                  cx={x}
                  cy={y}
                  r={22}
                  fill={spec.bg}
                  stroke={spec.border}
                  strokeWidth={spec.borderWidth}
                  strokeDasharray={spec.borderStyle === 'dashed' ? '4 3' : undefined}
                />
                <text x={x} y={y + 4} textAnchor="middle" fill={spec.text} fontSize={13} fontWeight={700} className="mono">
                  {String(item.value)}
                </text>
                <text x={x} y={y + 34} textAnchor="middle" fill="var(--text-muted)" fontSize={10} className="mono">
                  [{idx}]
                </text>
                {isFront && (
                  <text x={x} y={y - 28} textAnchor="middle" fill="var(--sem-done-text)" fontSize={10} fontWeight={700}>
                    front
                  </text>
                )}
                {isRear && (
                  <text x={x} y={y - (isFront ? 39 : 28)} textAnchor="middle" fill="var(--sem-pivot-text)" fontSize={10} fontWeight={700}>
                    rear
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (scene.displayMode === 'buckets' && scene.buckets) {
    return (
      <div style={{ padding: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <strong style={{ fontSize: 13 }}>{scene.title}</strong>
          {scene.hashBeam && (
            <span className="badge mono" style={{ borderColor: 'var(--sem-compare-border)', color: 'var(--sem-compare-text)' }}>
              {scene.hashBeam.hashExpr} → 桶[{scene.hashBeam.targetBucket}]
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {scene.buckets.map((bucket) => {
            const isBeamTarget = scene.hashBeam?.targetBucket === bucket.index;
            return (
              <div
                key={bucket.index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: `1.5px ${isBeamTarget ? 'dashed' : 'solid'} ${isBeamTarget ? 'var(--sem-compare-border)' : 'var(--border-color)'}`,
                  background: isBeamTarget ? 'var(--sem-compare-bg)' : 'var(--bg-subtle)',
                }}
              >
                <span className="mono" style={{ minWidth: 54, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  {bucket.label}
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, flex: 1 }}>
                  {bucket.entries.length === 0 ? (
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>∅ 空槽</span>
                  ) : (
                    bucket.entries.map((entry, idx) => {
                      const spec = SEMANTIC_STYLE_MAP[entry.state];
                      return (
                        <React.Fragment key={entry.id}>
                          {idx > 0 && <span style={{ color: 'var(--text-muted)', alignSelf: 'center' }}>→</span>}
                          <div
                            className={`mono ${entry.state === 'conflict' ? 'sem-hatch-conflict' : ''}`}
                            style={{
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: spec.bg,
                              border: `${spec.borderWidth}px ${spec.borderStyle} ${spec.border}`,
                              color: spec.text,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            {entry.tombstone ? 'DELETED (墓碑)' : entry.value ? `${entry.key}: ${entry.value}` : entry.key}
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const showBars = effectiveMode === 'bars' || effectiveMode === 'dual';
  const showBoxes = effectiveMode === 'boxes' || effectiveMode === 'dual';

  return (
    <div style={{ padding: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 6 }}>
        <strong style={{ fontSize: 14 }}>{scene.title}</strong>
        <div className="segmented-control">
          {(['boxes', 'bars', 'dual'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`segmented-item ${effectiveMode === m ? 'segmented-item-active' : ''}`}
              onClick={() => setViewSwitch(m)}
            >
              {m === 'boxes' ? '格子' : m === 'bars' ? '柱状' : '双视图'}
            </button>
          ))}
        </div>
      </div>

      {showBars && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: 6,
            height: 150,
            padding: '18px 8px 8px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            marginBottom: showBoxes ? 12 : 4,
          }}
        >
          {scene.items.map((item, idx) => {
            const spec = SEMANTIC_STYLE_MAP[item.state];
            const valNum = typeof item.value === 'number' ? Math.max(1, Math.abs(item.value)) : 10;
            const heightPx = Math.max(20, Math.round((valNum / maxVal) * 108));
            const isHovered = hoveredId === item.id;
            return (
              <motion.div
                key={item.id}
                layout
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                onMouseEnter={() => onHoverId(item.id)}
                onMouseLeave={() => onHoverId(null)}
                onClick={() => {
                  if (predictMode && onPredictClick) onPredictClick(String(idx));
                  if (onManipulationSelect) onManipulationSelect(String(idx));
                }}
                style={{
                  flex: '1 1 0',
                  maxWidth: 48,
                  minWidth: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: predictMode || onManipulationSelect ? 'pointer' : 'default',
                  opacity: spec.opacity ?? 1,
                }}
              >
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: spec.text, marginBottom: 3 }}>
                  {String(item.value)}
                </span>
                <div
                  className={item.state === 'conflict' ? 'sem-hatch-conflict' : ''}
                  style={{
                    width: '100%',
                    height: heightPx,
                    borderRadius: '6px 6px 2px 2px',
                    background: spec.bg,
                    border: `${spec.borderWidth}px ${spec.borderStyle} ${isHovered ? 'var(--accent)' : spec.border}`,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    paddingBottom: 4,
                  }}
                >
                  {item.stabilityTag && (
                    <span
                      title={`同值稳定性标记 ${item.stabilityTag}`}
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: item.stabilityTag === 'A' ? '#3b82f6' : '#8b5cf6',
                      }}
                    />
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {showBoxes && (
        <div style={{ overflowX: 'auto', paddingBottom: 6 }}>
          <div style={{ display: 'inline-flex', flexDirection: 'column', minWidth: '100%', alignItems: 'center' }}>
            {/* Top Pointers */}
            <div style={{ display: 'flex', gap: 8, minHeight: 22, marginBottom: 4 }}>
              {scene.items.map((item, idx) => {
                const topPtrs = (scene.pointers ?? []).filter(
                  (p) => p.index === idx && p.position !== 'bottom'
                );
                return (
                  <div
                    key={`tptr_${item.id}`}
                    style={{ width: 58, display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}
                  >
                    {topPtrs.map((p) => {
                      const pSpec = SEMANTIC_STYLE_MAP[p.color ?? 'pivot'];
                      return (
                        <span
                          key={p.name}
                          className="mono"
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 4,
                            background: pSpec.bg,
                            color: pSpec.text,
                            border: `1px solid ${pSpec.border}`,
                          }}
                        >
                          {p.name}↓
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Boxes */}
            <div style={{ display: 'flex', gap: 8 }}>
              {scene.items.map((item, idx) => {
                const spec = SEMANTIC_STYLE_MAP[item.state];
                const range = highlightRange ?? scene.activeRange;
                const inRange = range ? idx >= range[0] && idx <= range[1] : true;
                const isSelectedManip = swapManipulationSelected?.includes(String(idx));
                const isHovered = hoveredId === item.id;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                    onMouseEnter={() => onHoverId(item.id)}
                    onMouseLeave={() => onHoverId(null)}
                    onClick={() => {
                      if (predictMode && onPredictClick) onPredictClick(String(idx));
                      if (onManipulationSelect) onManipulationSelect(String(idx));
                    }}
                    className={`mono ${item.state === 'conflict' ? 'sem-hatch-conflict' : ''}`}
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: 12,
                      background: spec.bg,
                      border: `${isSelectedManip ? 3 : spec.borderWidth}px ${spec.borderStyle} ${
                        isSelectedManip || isHovered ? 'var(--accent)' : spec.border
                      }`,
                      color: spec.text,
                      opacity: inRange ? (spec.opacity ?? 1) : 0.36,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      cursor: predictMode || onManipulationSelect ? 'pointer' : 'default',
                      boxShadow: isHovered
                        ? '0 0 0 3px var(--accent-soft-border), var(--shadow-md)'
                        : predictMode
                        ? '0 2px 8px rgba(139, 92, 246, 0.16)'
                        : 'var(--shadow-sm)',
                    }}
                  >
                    {spec.badgeText && (
                      <span
                        style={{
                          position: 'absolute',
                          top: -8,
                          right: -6,
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '1px 4px',
                          borderRadius: 4,
                          background: spec.border,
                          color: '#fff',
                        }}
                      >
                        {spec.badgeText}
                      </span>
                    )}
                    {item.badge && (
                      <span style={{ fontSize: 9, color: 'var(--text-muted)', lineHeight: 1 }}>{item.badge}</span>
                    )}
                    <span style={{ fontSize: 16, fontWeight: 700 }}>{String(item.value)}</span>
                    {item.stabilityTag && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 3,
                          right: 4,
                          fontSize: 9,
                          fontWeight: 700,
                          color: item.stabilityTag === 'A' ? '#2563eb' : '#7c3aed',
                        }}
                      >
                        _{item.stabilityTag}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* Indices + SubLabels + Active Range Bar */}
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              {scene.items.map((item, idx) => {
                const range = highlightRange ?? scene.activeRange;
                const inRange = range ? idx >= range[0] && idx <= range[1] : false;
                const bottomPtrs = (scene.pointers ?? []).filter(
                  (p) => p.index === idx && p.position === 'bottom'
                );
                return (
                  <div key={`idx_${item.id}`} style={{ width: 58, textAlign: 'center' }}>
                    {range && (
                      <div
                        style={{
                          height: 3,
                          borderRadius: 2,
                          marginBottom: 2,
                          background: inRange ? 'var(--sem-compare-border)' : 'transparent',
                        }}
                      />
                    )}
                    <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      [{idx}]
                    </div>
                    {item.subLabel && (
                      <div className="mono" style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                        {item.subLabel}
                      </div>
                    )}
                    {bottomPtrs.map((p) => (
                      <div key={p.name} className="mono" style={{ fontSize: 10, fontWeight: 700, color: 'var(--sem-pivot-text)' }}>
                        ↑{p.name}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
