import React from 'react';
import { LinkedListScene } from '../../types/trace';
import { SEMANTIC_STYLE_MAP } from './semantics';

interface LinkedListRendererProps {
  scene: LinkedListScene;
  hoveredId: string | null;
  onHoverId: (id: string | null) => void;
  predictMode?: boolean;
  onPredictClick?: (targetId: string) => void;
}

export const LinkedListRenderer: React.FC<LinkedListRendererProps> = ({
  scene,
  hoveredId,
  onHoverId,
  predictMode,
  onPredictClick,
}) => {
  const nodeWidth = 104;
  const nodeHeight = 58;
  const gap = 42;
  const paddingX = 28;
  const totalWidth = Math.max(420, paddingX * 2 + scene.nodes.length * (nodeWidth + gap));
  const yBase = 68;

  const posMap = new Map<string, { x: number; y: number }>();
  scene.nodes.forEach((node, idx) => {
    posMap.set(node.id, {
      x: paddingX + idx * (nodeWidth + gap),
      y: node.isLeaked ? yBase + 84 : yBase,
    });
  });

  const svgHeight = scene.nodes.some((n) => n.isLeaked) ? 240 : 185;

  return (
    <div style={{ padding: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <strong style={{ fontSize: 13 }}>{scene.title}</strong>
        <span className="badge">
          {scene.mode === 'singly' ? '单向链表' : scene.mode === 'doubly' ? '双向链表' : '环形链表'}
        </span>
      </div>

      {scene.brokenEdgeWarning && (
        <div
          style={{
            marginBottom: 8,
            padding: '6px 10px',
            borderRadius: 8,
            background: 'var(--sem-conflict-bg)',
            border: '1px solid var(--sem-conflict-border)',
            color: 'var(--sem-conflict-text)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          ⚠ {scene.brokenEdgeWarning}
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${totalWidth} ${svgHeight}`} style={{ width: '100%', minWidth: Math.min(totalWidth, 560), height: svgHeight }}>
          <defs>
            <marker id="ll-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
              <polygon points="0 0, 8 3.5, 0 7" fill="var(--text-secondary)" />
            </marker>
            <marker id="ll-arrow-warn" markerWidth="8" markerHeight="8" refX="7" refY="3.5" orient="auto">
              <polygon points="0 0, 8 3.5, 0 7" fill="var(--sem-conflict-border)" />
            </marker>
          </defs>

          {/* Edges */}
          {scene.nodes.map((node) => {
            const from = posMap.get(node.id);
            if (!from) return null;
            const target = node.nextId ? posMap.get(node.nextId) : undefined;
            if (!target) {
              return (
                <text
                  key={`null_${node.id}`}
                  x={from.x + nodeWidth + 10}
                  y={from.y + nodeHeight / 2 + 4}
                  fontSize={11}
                  fill="var(--text-muted)"
                  className="mono"
                >
                  → nullptr
                </text>
              );
            }
            const startX = from.x + nodeWidth;
            const startY = from.y + nodeHeight / 2;
            const endX = target.x;
            const endY = target.y + nodeHeight / 2;

            // Back-edge (circular or reversal) uses curved arc
            const isBackOrJump = target.x <= from.x || Math.abs(target.x - from.x) > nodeWidth + gap + 10;
            const pathD = isBackOrJump
              ? `M ${startX} ${startY} C ${startX + 35} ${startY - 52}, ${endX - 35} ${endY - 52}, ${endX} ${endY}`
              : `M ${startX} ${startY} L ${endX - 2} ${endY}`;

            return (
              <g key={`edge_${node.id}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={node.isLeaked ? 'var(--sem-conflict-border)' : 'var(--text-secondary)'}
                  strokeWidth={2}
                  strokeDasharray={node.isLeaked ? '5 4' : undefined}
                  markerEnd={node.isLeaked ? 'url(#ll-arrow-warn)' : 'url(#ll-arrow)'}
                />
                {scene.mode === 'doubly' && node.prevId && posMap.get(node.prevId) && (
                  <path
                    d={`M ${from.x} ${from.y + nodeHeight - 12} L ${posMap.get(node.prevId)!.x + nodeWidth + 2} ${
                      posMap.get(node.prevId)!.y + nodeHeight - 12
                    }`}
                    fill="none"
                    stroke="var(--sem-pivot-border)"
                    strokeWidth={1.5}
                    strokeDasharray="3 2"
                    markerEnd="url(#ll-arrow)"
                  />
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {scene.nodes.map((node) => {
            const pos = posMap.get(node.id)!;
            const spec = SEMANTIC_STYLE_MAP[node.state];
            const ptrs = (scene.pointers ?? []).filter((p) => p.nodeId === node.id);
            const isHovered = hoveredId === node.id;

            return (
              <g
                key={node.id}
                onMouseEnter={() => onHoverId(node.id)}
                onMouseLeave={() => onHoverId(null)}
                onClick={() => predictMode && onPredictClick && onPredictClick(node.id)}
                style={{ cursor: predictMode ? 'pointer' : 'default' }}
              >
                {ptrs.map((p, pIdx) => (
                  <text
                    key={p.name}
                    x={pos.x + nodeWidth / 2}
                    y={pos.y - 8 - pIdx * 14}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill="var(--sem-pivot-text)"
                    className="mono"
                  >
                    {p.name} ↓
                  </text>
                ))}
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={nodeWidth}
                  height={nodeHeight}
                  rx={10}
                  fill={spec.bg}
                  stroke={isHovered ? 'var(--accent)' : spec.border}
                  strokeWidth={isHovered ? 3 : spec.borderWidth}
                  strokeDasharray={node.isDummy || spec.borderStyle === 'dashed' ? '5 3' : undefined}
                />
                <line
                  x1={pos.x + 62}
                  y1={pos.y}
                  x2={pos.x + 62}
                  y2={pos.y + nodeHeight}
                  stroke={spec.border}
                  strokeWidth={1}
                />
                <text x={pos.x + 31} y={pos.y + 29} textAnchor="middle" fontSize={15} fontWeight={700} fill={spec.text} className="mono">
                  {String(node.val)}
                </text>
                <text x={pos.x + 31} y={pos.y + 46} textAnchor="middle" fontSize={9} fill="var(--text-muted)" className="mono">
                  {node.address}
                </text>
                <text x={pos.x + 83} y={pos.y + 32} textAnchor="middle" fontSize={10} fill="var(--text-secondary)" className="mono">
                  next
                </text>
                {node.isLeaked && (
                  <text x={pos.x + nodeWidth / 2} y={pos.y + nodeHeight + 14} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--sem-conflict-text)">
                    孤岛内存泄漏!
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
