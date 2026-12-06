import React, { useState } from 'react';
import { GraphScene } from '../../types/trace';
import { SEMANTIC_STYLE_MAP } from './semantics';

interface GraphRendererProps {
  scene: GraphScene;
  hoveredId: string | null;
  onHoverId: (id: string | null) => void;
  predictMode?: boolean;
  onPredictClick?: (targetId: string) => void;
  onModifyGraph?: (nextGraph: {
    vertices: { id: string; label: string; x: number; y: number }[];
    edges: { from: string; to: string; weight: number }[];
    directed: boolean;
    weighted: boolean;
  }) => void;
}

export const GraphRenderer: React.FC<GraphRendererProps> = ({
  scene,
  hoveredId,
  onHoverId,
  predictMode,
  onPredictClick,
  onModifyGraph,
}) => {
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const vMap = new Map(scene.vertices.map((v) => [v.id, v]));

  const emitGraphChange = (
    vertices: { id: string; label: string; x: number; y: number }[],
    edges: { from: string; to: string; weight: number }[],
    directed = scene.directed,
    weighted = scene.weighted
  ) => {
    onModifyGraph?.({ vertices, edges, directed, weighted });
  };

  const handleSvgDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onModifyGraph) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 440);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 260);
    const nextIdx = scene.vertices.length;
    const label = String.fromCharCode(65 + (nextIdx % 26)) + (nextIdx >= 26 ? String(Math.floor(nextIdx / 26)) : '');
    const id = `v_${label}`;
    if (vMap.has(id)) return;
    emitGraphChange(
      [...scene.vertices.map((v) => ({ id: v.id, label: v.label, x: v.x, y: v.y })), { id, label, x, y }],
      scene.edges.map((ed) => ({ from: ed.from, to: ed.to, weight: ed.weight ?? 1 }))
    );
  };

  const handleVertexClick = (vid: string) => {
    if (predictMode && onPredictClick) {
      onPredictClick(vid);
      return;
    }
    if (!onModifyGraph) return;
    if (!connectFrom) {
      setConnectFrom(vid);
    } else if (connectFrom === vid) {
      setConnectFrom(null);
    } else {
      const exists = scene.edges.some(
        (ed) => (ed.from === connectFrom && ed.to === vid) || (!scene.directed && ed.from === vid && ed.to === connectFrom)
      );
      if (!exists) {
        emitGraphChange(
          scene.vertices.map((v) => ({ id: v.id, label: v.label, x: v.x, y: v.y })),
          [...scene.edges.map((ed) => ({ from: ed.from, to: ed.to, weight: ed.weight ?? 1 })), { from: connectFrom, to: vid, weight: 1 }]
        );
      }
      setConnectFrom(null);
    }
  };

  const handleEdgeClick = (from: string, to: string, curWeight = 1) => {
    if (!onModifyGraph || !scene.weighted) return;
    const nextW = (curWeight % 9) + 1;
    emitGraphChange(
      scene.vertices.map((v) => ({ id: v.id, label: v.label, x: v.x, y: v.y })),
      scene.edges.map((ed) => (ed.from === from && ed.to === to ? { from: ed.from, to: ed.to, weight: nextW } : { from: ed.from, to: ed.to, weight: ed.weight ?? 1 }))
    );
  };

  // Build adjacency matrix & adjacency list
  const adjList = new Map<string, { to: string; weight?: number }[]>();
  scene.vertices.forEach((v) => adjList.set(v.id, []));
  scene.edges.forEach((e) => {
    adjList.get(e.from)?.push({ to: e.to, weight: e.weight });
    if (!scene.directed) {
      adjList.get(e.to)?.push({ to: e.from, weight: e.weight });
    }
  });

  return (
    <div style={{ padding: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
        <strong style={{ fontSize: 13 }}>{scene.title}</strong>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          {onModifyGraph && (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  emitGraphChange(
                    scene.vertices.map((v) => ({ id: v.id, label: v.label, x: v.x, y: v.y })),
                    scene.edges.map((ed) => ({ from: ed.from, to: ed.to, weight: ed.weight ?? 1 })),
                    !scene.directed,
                    scene.weighted
                  )
                }
              >
                {scene.directed ? '有向图' : '无向图'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  emitGraphChange(
                    scene.vertices.map((v) => ({ id: v.id, label: v.label, x: v.x, y: v.y })),
                    scene.edges.map((ed) => ({ from: ed.from, to: ed.to, weight: ed.weight ?? 1 })),
                    scene.directed,
                    !scene.weighted
                  )
                }
              >
                {scene.weighted ? '带权' : '无权'}
              </button>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {connectFrom ? `已选起点 ${vMap.get(connectFrom)?.label}，再点终点连边` : '双击空白加点 · 依次点击两点连边'}
              </span>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: scene.showMatrices ? 'minmax(260px, 1.3fr) minmax(220px, 1fr)' : '1fr', gap: 10 }}>
        {/* Graph Canvas */}
        <div className="card" style={{ padding: 8, background: 'var(--bg-subtle)' }}>
          <svg
            viewBox="0 0 440 260"
            onDoubleClick={handleSvgDoubleClick}
            style={{ width: '100%', height: 245, cursor: onModifyGraph ? 'crosshair' : 'default' }}
          >
            <defs>
              <marker id="graph-arrow" markerWidth="8" markerHeight="8" refX="20" refY="3.5" orient="auto">
                <polygon points="0 0, 8 3.5, 0 7" fill="var(--text-secondary)" />
              </marker>
            </defs>

            {scene.edges.map((edge) => {
              const from = vMap.get(edge.from);
              const to = vMap.get(edge.to);
              if (!from || !to) return null;
              const spec = SEMANTIC_STYLE_MAP[edge.state];
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2;
              return (
                <g
                  key={edge.id}
                  onClick={() => handleEdgeClick(edge.from, edge.to, edge.weight)}
                  style={{ cursor: scene.weighted && onModifyGraph ? 'pointer' : 'default' }}
                >
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={edge.state === 'default' ? 'var(--border-strong)' : spec.border}
                    strokeWidth={edge.state === 'default' ? 2 : 3}
                    markerEnd={edge.directed ? 'url(#graph-arrow)' : undefined}
                  />
                  {scene.weighted && (
                    <g>
                      <circle cx={mx} cy={my} r={10} fill="var(--bg-surface)" stroke="var(--border-color)" />
                      <text x={mx} y={my + 3} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--text-primary)" className="mono">
                        {edge.weight ?? 1}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {scene.vertices.map((v) => {
              const spec = SEMANTIC_STYLE_MAP[v.state];
              const isHovered = hoveredId === v.id || connectFrom === v.id;
              return (
                <g
                  key={v.id}
                  onMouseEnter={() => onHoverId(v.id)}
                  onMouseLeave={() => onHoverId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleVertexClick(v.id);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={18}
                    fill={spec.bg}
                    stroke={isHovered ? 'var(--accent)' : spec.border}
                    strokeWidth={isHovered ? 3 : spec.borderWidth}
                  />
                  <text x={v.x} y={v.y + 4} textAnchor="middle" fontSize={13} fontWeight={700} fill={spec.text} className="mono">
                    {v.label}
                  </text>
                  {v.distance !== undefined && (
                    <text x={v.x} y={v.y - 22} textAnchor="middle" fontSize={9} fontWeight={700} fill="var(--sem-compare-text)" className="mono">
                      d={v.distance}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Matrices & AdjList */}
        {scene.showMatrices && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="card" style={{ padding: 8, overflowX: 'auto' }}>
              <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>邻接矩阵（悬停顶点联动）</div>
              <table className="mono" style={{ borderCollapse: 'collapse', fontSize: 11, width: '100%', textAlign: 'center' }}>
                <thead>
                  <tr>
                    <th style={{ padding: 3 }} />
                    {scene.vertices.map((v) => (
                      <th key={v.id} style={{ padding: 3, color: hoveredId === v.id ? 'var(--accent)' : 'var(--text-secondary)' }}>
                        {v.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {scene.vertices.map((rowV) => (
                    <tr key={rowV.id}>
                      <th style={{ padding: 3, color: hoveredId === rowV.id ? 'var(--accent)' : 'var(--text-secondary)' }}>
                        {rowV.label}
                      </th>
                      {scene.vertices.map((colV) => {
                        const ed = scene.edges.find(
                          (e) =>
                            (e.from === rowV.id && e.to === colV.id) ||
                            (!scene.directed && e.from === colV.id && e.to === rowV.id)
                        );
                        const active = hoveredId === rowV.id || hoveredId === colV.id;
                        return (
                          <td
                            key={colV.id}
                            style={{
                              padding: 3,
                              border: '1px solid var(--border-color)',
                              background: ed
                                ? active
                                  ? 'var(--sem-compare-bg)'
                                  : 'var(--bg-subtle)'
                                : 'transparent',
                              fontWeight: ed ? 700 : 400,
                            }}
                          >
                            {ed ? (scene.weighted ? ed.weight ?? 1 : 1) : 0}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card" style={{ padding: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>邻接表</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {scene.vertices.map((v) => (
                  <div
                    key={v.id}
                    onMouseEnter={() => onHoverId(v.id)}
                    onMouseLeave={() => onHoverId(null)}
                    className="mono"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      padding: '2px 6px',
                      borderRadius: 6,
                      background: hoveredId === v.id ? 'var(--sem-compare-bg)' : 'var(--bg-subtle)',
                    }}
                  >
                    <strong>{v.label}:</strong>
                    <span>
                      {(adjList.get(v.id) ?? [])
                        .map((item) => {
                          const lbl = vMap.get(item.to)?.label ?? item.to;
                          return scene.weighted ? `${lbl}(${item.weight ?? 1})` : lbl;
                        })
                        .join(' → ') || '∅'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {(scene.auxStructure || scene.visitedSet) && (
        <div style={{ marginTop: 8, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {scene.auxStructure && (
            <div className="badge mono">
              {scene.auxStructure.title}: [{scene.auxStructure.items.join(', ')}]
            </div>
          )}
          {scene.visitedSet && (
            <div className="badge mono" style={{ borderColor: 'var(--sem-done-border)', color: 'var(--sem-done-text)' }}>
              visited: {'{' + scene.visitedSet.join(', ') + '}'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
