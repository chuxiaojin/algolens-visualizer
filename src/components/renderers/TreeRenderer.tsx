import React, { useMemo } from 'react';
import { hierarchy, tree as d3Tree } from 'd3-hierarchy';
import { motion } from 'framer-motion';
import { TreeNodeData, TreeScene } from '../../types/trace';
import { SEMANTIC_STYLE_MAP } from './semantics';

interface TreeRendererProps {
  scene: TreeScene;
  hoveredId: string | null;
  onHoverId: (id: string | null) => void;
  predictMode?: boolean;
  onPredictClick?: (targetId: string) => void;
  highlightIds?: string[];
  onInteractiveAction?: (action: { type: 'add_leaf' | 'delete_node'; nodeId: string }) => void;
}

interface HierarchyDatum {
  id: string;
  data: TreeNodeData;
  isGhost?: boolean;
  children?: HierarchyDatum[];
}

export const TreeRenderer: React.FC<TreeRendererProps> = ({
  scene,
  hoveredId,
  onHoverId,
  predictMode,
  onPredictClick,
  highlightIds,
  onInteractiveAction,
}) => {
  const layout = useMemo(() => {
    if (!scene.rootId || scene.nodes.length === 0) {
      return { nodes: [], links: [], width: 420, height: 220 };
    }
    const map = new Map<string, TreeNodeData>();
    for (const n of scene.nodes) map.set(n.id, n);

    const visited = new Set<string>();
    const buildDatum = (id: string, depth: number): HierarchyDatum | null => {
      if (visited.has(id) || depth > 14) return null;
      const node = map.get(id);
      if (!node) return null;
      visited.add(id);

      const children: HierarchyDatum[] = [];
      const hasAnyChild = Boolean(node.leftId || node.rightId);
      if (hasAnyChild) {
        if (node.leftId) {
          const left = buildDatum(node.leftId, depth + 1);
          if (left) children.push(left);
        } else {
          children.push({
            id: `ghost_l_${id}`,
            data: { id: `ghost_l_${id}`, label: '∅', leftId: null, rightId: null, state: 'eliminated' },
            isGhost: true,
          });
        }
        if (node.rightId) {
          const right = buildDatum(node.rightId, depth + 1);
          if (right) children.push(right);
        } else {
          children.push({
            id: `ghost_r_${id}`,
            data: { id: `ghost_r_${id}`, label: '∅', leftId: null, rightId: null, state: 'eliminated' },
            isGhost: true,
          });
        }
      }
      return {
        id: node.id,
        data: node,
        children: children.length > 0 ? children : undefined,
      };
    };

    const rootDatum = buildDatum(scene.rootId, 0);
    if (!rootDatum) return { nodes: [], links: [], width: 420, height: 220 };

    const root = hierarchy(rootDatum);
    const leafCount = Math.max(1, root.leaves().length);
    const depthCount = Math.max(1, root.height + 1);
    const width = Math.max(460, leafCount * 76);
    const height = Math.max(220, depthCount * 78 + 44);

    const treeLayout = d3Tree<HierarchyDatum>().size([width - 80, height - 80]);
    const laidOut = treeLayout(root);

    const nodes = laidOut.descendants().map((d) => ({
      id: d.data.id,
      x: d.x + 40,
      y: d.y + 38,
      node: d.data.data,
      isGhost: Boolean(d.data.isGhost),
    }));

    const links = laidOut.links().map((l) => ({
      id: `${l.source.data.id}->${l.target.data.id}`,
      x1: l.source.x + 40,
      y1: l.source.y + 38,
      x2: l.target.x + 40,
      y2: l.target.y + 38,
      isGhost: Boolean(l.target.data.isGhost),
      targetState: l.target.data.data.state,
    }));

    return { nodes, links, width, height };
  }, [scene]);

  return (
    <div style={{ padding: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
        <strong style={{ fontSize: 13 }}>{scene.title}</strong>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {scene.rotationLabel && (
            <span className="badge" style={{ borderColor: 'var(--sem-swap-border)', color: 'var(--sem-swap-text)' }}>
              {scene.rotationLabel}
            </span>
          )}
          {onInteractiveAction && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>提示：双击叶子可交互扩展节点</span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 360px', overflowX: 'auto' }}>
          {layout.nodes.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>空树</div>
          ) : (
            <svg viewBox={`0 0 ${layout.width} ${layout.height}`} style={{ width: '100%', minWidth: Math.min(layout.width, 460), height: Math.min(layout.height, 360) }}>
              {layout.links.map((lk) => (
                <line
                  key={lk.id}
                  x1={lk.x1}
                  y1={lk.y1}
                  x2={lk.x2}
                  y2={lk.y2}
                  stroke={
                    lk.isGhost
                      ? 'var(--border-color)'
                      : lk.targetState === 'conflict'
                      ? 'var(--sem-conflict-border)'
                      : lk.targetState === 'done'
                      ? 'var(--sem-done-border)'
                      : 'var(--border-strong)'
                  }
                  strokeWidth={lk.isGhost ? 1 : 2}
                  strokeDasharray={lk.isGhost || lk.targetState === 'conflict' ? '4 4' : undefined}
                  opacity={lk.isGhost ? 0.45 : 1}
                />
              ))}

              {layout.nodes.map((item) => {
                if (item.isGhost) {
                  return (
                    <g key={item.id} opacity={0.45}>
                      <circle cx={item.x} cy={item.y} r={12} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
                      <text x={item.x} y={item.y + 4} textAnchor="middle" fontSize={10} fill="var(--text-muted)" className="mono">
                        ∅
                      </text>
                    </g>
                  );
                }

                const node = item.node;
                const spec = SEMANTIC_STYLE_MAP[node.state];
                const isHovered = hoveredId === node.id || highlightIds?.includes(node.id);
                const r = scene.isCallTree ? 23 : 21;

                return (
                  <motion.g
                    key={node.id}
                    initial={false}
                    animate={{ x: item.x, y: item.y }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    onMouseEnter={() => onHoverId(node.id)}
                    onMouseLeave={() => onHoverId(null)}
                    onClick={() => predictMode && onPredictClick && onPredictClick(node.id)}
                    onDoubleClick={() => onInteractiveAction?.({ type: 'add_leaf', nodeId: node.id })}
                    style={{ cursor: predictMode || onInteractiveAction ? 'pointer' : 'default' }}
                  >
                    <circle
                      cx={0}
                      cy={0}
                      r={r}
                      fill={spec.bg}
                      stroke={isHovered ? 'var(--accent)' : spec.border}
                      strokeWidth={isHovered ? 3.2 : spec.borderWidth}
                      strokeDasharray={spec.borderStyle === 'dashed' ? '4 3' : undefined}
                      opacity={spec.opacity ?? 1}
                    />
                    <text
                      x={0}
                      y={node.subText ? -1 : 4}
                      textAnchor="middle"
                      fontSize={node.label.length > 5 ? 10 : 12}
                      fontWeight={700}
                      fill={spec.text}
                      className="mono"
                    >
                      {node.label}
                    </text>
                    {node.subText && (
                      <text x={0} y={11} textAnchor="middle" fontSize={9} fill="var(--text-muted)" className="mono">
                        {node.subText}
                      </text>
                    )}

                    {/* AVL height & bf badge */}
                    {(node.height !== undefined || node.balanceFactor !== undefined) && (
                      <g transform="translate(18, -20)">
                        <rect
                          x={-16}
                          y={-9}
                          width={46}
                          height={16}
                          rx={4}
                          fill={Math.abs(node.balanceFactor ?? 0) >= 2 ? 'var(--sem-conflict-bg)' : 'var(--bg-surface)'}
                          stroke={Math.abs(node.balanceFactor ?? 0) >= 2 ? 'var(--sem-conflict-border)' : 'var(--border-color)'}
                        />
                        <text
                          x={7}
                          y={2}
                          textAnchor="middle"
                          fontSize={9}
                          fontWeight={700}
                          fill={Math.abs(node.balanceFactor ?? 0) >= 2 ? 'var(--sem-conflict-text)' : 'var(--text-secondary)'}
                          className="mono"
                        >
                          h{node.height ?? 0}|bf{node.balanceFactor ?? 0}
                        </text>
                      </g>
                    )}

                    {/* BST range badge */}
                    {node.rangeLabel && (
                      <text x={0} y={r + 13} textAnchor="middle" fontSize={9} fill="var(--text-muted)" className="mono">
                        {node.rangeLabel}
                      </text>
                    )}

                    {/* Traversal Euler pass badge */}
                    {node.visitBadge && (
                      <text x={0} y={-r - 6} textAnchor="middle" fontSize={9} fontWeight={700} fill="var(--sem-pivot-text)" className="mono">
                        {node.visitBadge}
                      </text>
                    )}
                  </motion.g>
                );
              })}
            </svg>
          )}
        </div>

        {scene.auxQueueOrStack && (
          <div className="card" style={{ padding: 10, minWidth: 140 }}>
            <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6 }}>{scene.auxQueueOrStack.label}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {scene.auxQueueOrStack.items.length === 0 ? (
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>空</span>
              ) : (
                scene.auxQueueOrStack.items.map((it, idx) => (
                  <div key={`${it}_${idx}`} className="mono" style={{ fontSize: 12, padding: '3px 8px', borderRadius: 6, background: 'var(--bg-subtle)' }}>
                    {it}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {scene.traversalResult && (
        <div style={{ marginTop: 10, padding: 8, borderRadius: 8, background: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 700 }}>输出序列：</span>
          {scene.traversalResult.length === 0 ? (
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>等待记录节点...</span>
          ) : (
            scene.traversalResult.map((t, i) => (
              <button
                key={`${t.id}_${i}`}
                type="button"
                onMouseEnter={() => onHoverId(t.id)}
                onMouseLeave={() => onHoverId(null)}
                className="btn btn-sm mono"
                style={{
                  borderColor: hoveredId === t.id ? 'var(--accent)' : 'var(--sem-done-border)',
                  background: 'var(--sem-done-bg)',
                  color: 'var(--sem-done-text)',
                }}
              >
                {t.label}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
