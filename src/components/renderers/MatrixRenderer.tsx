import React, { useState } from 'react';
import { MatrixCell, MatrixScene } from '../../types/trace';
import { SEMANTIC_STYLE_MAP } from './semantics';

interface MatrixRendererProps {
  scene: MatrixScene;
  predictMode?: boolean;
  onPredictClick?: (targetId: string) => void;
}

export const MatrixRenderer: React.FC<MatrixRendererProps> = ({
  scene,
  predictMode,
  onPredictClick,
}) => {
  const [hoveredCell, setHoveredCell] = useState<MatrixCell | null>(null);
  const rows = scene.rowHeaders.length;
  const cols = scene.colHeaders.length;

  const cellMap = new Map<string, MatrixCell>();
  for (const c of scene.cells) cellMap.set(`${c.row}_${c.col}`, c);

  if (scene.mode === 'chessboard') {
    const n = rows;
    const cellSize = Math.min(46, Math.floor(320 / Math.max(1, n)));
    return (
      <div style={{ padding: 10 }}>
        <strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>{scene.title}</strong>
        <div style={{ position: 'relative', display: 'inline-block', border: '2px solid var(--border-strong)', borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, ${cellSize}px)` }}>
            {Array.from({ length: n }).map((_, r) =>
              Array.from({ length: n }).map((__, c) => {
                const cell = cellMap.get(`${r}_${c}`);
                const isDark = (r + c) % 2 === 1;
                const val = String(cell?.value ?? '');
                const spec = SEMANTIC_STYLE_MAP[cell?.state ?? 'default'];
                return (
                  <div
                    key={`${r}_${c}`}
                    style={{
                      width: cellSize,
                      height: cellSize,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: Math.max(16, Math.round(cellSize * 0.5)),
                      background:
                        cell && cell.state !== 'default'
                          ? spec.bg
                          : isDark
                          ? 'rgba(148,163,184,0.22)'
                          : 'var(--bg-surface)',
                      color: spec.text,
                      border: cell?.state === 'conflict' ? '1.5px dashed var(--sem-conflict-border)' : '1px solid var(--border-color)',
                    }}
                  >
                    {val === 'Q' ? '♛' : val}
                  </div>
                );
              })
            )}
          </div>
          {scene.queenConflicts && scene.queenConflicts.length > 0 && (
            <svg
              width={n * cellSize}
              height={n * cellSize}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              {scene.queenConflicts.map((cf, i) => (
                <line
                  key={i}
                  x1={(cf.c1 + 0.5) * cellSize}
                  y1={(cf.r1 + 0.5) * cellSize}
                  x2={(cf.c2 + 0.5) * cellSize}
                  y2={(cf.r2 + 0.5) * cellSize}
                  stroke="var(--sem-conflict-border)"
                  strokeWidth={2.5}
                  strokeDasharray="4 3"
                />
              ))}
            </svg>
          )}
        </div>
      </div>
    );
  }

  const colW = 54;
  const rowH = 38;
  const headerW = 92;

  return (
    <div style={{ padding: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
        <strong style={{ fontSize: 13 }}>{scene.title}</strong>
        {scene.comparisonBubble && (
          <span
            className="mono"
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 8,
              background: 'var(--sem-swap-bg)',
              border: '1px solid var(--sem-swap-border)',
              color: 'var(--sem-swap-text)',
            }}
          >
            {scene.comparisonBubble}
          </span>
        )}
      </div>

      <div style={{ overflowX: 'auto', position: 'relative' }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <table className="mono" style={{ borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr>
                <th style={{ width: headerW, height: 30, textAlign: 'left', padding: '0 6px', fontSize: 11, color: 'var(--text-muted)' }}>
                  状态 \ 容量/列
                </th>
                {scene.colHeaders.map((ch, c) => (
                  <th key={c} style={{ width: colW, height: 30, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', fontSize: 11 }}>
                    {ch}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scene.rowHeaders.map((rh, r) => (
                <tr key={r}>
                  <th style={{ width: headerW, height: rowH, border: '1px solid var(--border-color)', background: 'var(--bg-subtle)', fontSize: 11, textAlign: 'left', padding: '0 6px' }}>
                    {rh}
                  </th>
                  {Array.from({ length: cols }).map((__, c) => {
                    const cell = cellMap.get(`${r}_${c}`);
                    const spec = SEMANTIC_STYLE_MAP[cell?.state ?? 'default'];
                    return (
                      <td
                        key={c}
                        onMouseEnter={() => cell && setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => predictMode && onPredictClick && onPredictClick(`${r},${c}`)}
                        style={{
                          width: colW,
                          height: rowH,
                          textAlign: 'center',
                          border: `${spec.borderWidth}px ${spec.borderStyle} ${
                            cell?.isBestPath ? 'var(--sem-done-border)' : spec.border
                          }`,
                          background: cell?.isBestPath ? 'var(--sem-done-bg)' : spec.bg,
                          color: cell?.isBestPath ? 'var(--sem-done-text)' : spec.text,
                          fontWeight: cell?.state !== 'default' ? 700 : 500,
                          cursor: predictMode ? 'pointer' : 'help',
                        }}
                      >
                        {cell ? String(cell.value) : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Dependency arrows overlay */}
          {scene.dependencies && scene.dependencies.length > 0 && (
            <svg
              width={headerW + cols * colW}
              height={30 + rows * rowH}
              style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
            >
              <defs>
                <marker id="dp-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
                  <polygon points="0 0, 7 3, 0 6" fill="var(--sem-compare-border)" />
                </marker>
              </defs>
              {scene.dependencies.map((dep, idx) => {
                const x1 = headerW + (dep.from[1] + 0.5) * colW;
                const y1 = 30 + (dep.from[0] + 0.5) * rowH;
                const x2 = headerW + (dep.to[1] + 0.5) * colW;
                const y2 = 30 + (dep.to[0] + 0.5) * rowH;
                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="var(--sem-compare-border)"
                    strokeWidth={2}
                    strokeDasharray="3 2"
                    markerEnd="url(#dp-arrow)"
                  />
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {hoveredCell && (hoveredCell.tooltip || hoveredCell.formula) && (
        <div
          style={{
            marginTop: 8,
            padding: '7px 10px',
            borderRadius: 8,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            fontSize: 12,
          }}
        >
          <strong>格子 ({hoveredCell.row}, {hoveredCell.col})：</strong>
          {hoveredCell.tooltip && <span>{hoveredCell.tooltip} </span>}
          {hoveredCell.formula && <code className="mono" style={{ color: 'var(--sem-pivot-text)' }}>{hoveredCell.formula}</code>}
        </div>
      )}
    </div>
  );
};
