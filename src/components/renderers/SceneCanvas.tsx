import React, { useMemo, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { SemanticState, StepSnapshot, VisualScene } from '../../types/trace';
import { LEGEND_ITEMS, SEMANTIC_STYLE_MAP } from './semantics';
import { ArrayRenderer } from './ArrayRenderer';
import { LinkedListRenderer } from './LinkedListRenderer';
import { TreeRenderer } from './TreeRenderer';
import { GraphRenderer } from './GraphRenderer';
import { MatrixRenderer } from './MatrixRenderer';
import { SpecialRenderer } from './SpecialRenderer';
import { MemoryDrawer } from './MemoryDrawer';

interface SceneCanvasProps {
  step: StepSnapshot | undefined;
  hoveredId: string | null;
  onHoverId: (id: string | null) => void;
  showMemoryDrawer: boolean;
  supportsMemoryView: boolean;
  onToggleMemory: () => void;
  beginnerMode?: boolean;
  embedded?: boolean;
  highlightIds?: string[];
  highlightRange?: [number, number];
  predictMode?: boolean;
  onPredictClick?: (targetId: string) => void;
  swapManipulationSelected?: string[];
  onManipulationSelect?: (targetId: string) => void;
  onModifyGraph?: (nextGraph: {
    vertices: { id: string; label: string; x: number; y: number }[];
    edges: { from: string; to: string; weight: number }[];
    directed: boolean;
    weighted: boolean;
  }) => void;
  onTreeAction?: (action: { type: 'add_leaf' | 'delete_node'; nodeId: string }) => void;
}

const CONCISE_LABELS: Record<SemanticState, string> = {
  default: '未处理',
  compare: '比较',
  swap: '交换 / 更新',
  done: '已完成',
  pivot: '基准 / 焦点',
  conflict: '冲突 / 跳过',
  eliminated: '已排除',
};

function collectActiveStates(step: StepSnapshot | undefined): Set<SemanticState> {
  const used = new Set<SemanticState>(['compare', 'swap', 'done']);
  if (!step) return used;
  for (const scene of step.scenes) {
    if (scene.kind === 'array') {
      for (const it of scene.items) used.add(it.state);
      for (const b of scene.buckets ?? []) {
        for (const e of b.entries) used.add(e.state);
      }
    } else if (scene.kind === 'linked-list') {
      for (const n of scene.nodes) used.add(n.state);
    } else if (scene.kind === 'tree') {
      for (const n of scene.nodes) used.add(n.state);
    } else if (scene.kind === 'graph') {
      for (const v of scene.vertices) used.add(v.state);
      for (const e of scene.edges) used.add(e.state);
    } else if (scene.kind === 'matrix') {
      for (const c of scene.cells) used.add(c.state);
    }
  }
  used.delete('default');
  return used;
}

export const SceneCanvas: React.FC<SceneCanvasProps> = ({
  step,
  hoveredId,
  onHoverId,
  showMemoryDrawer,
  supportsMemoryView,
  onToggleMemory,
  beginnerMode = false,
  embedded = false,
  highlightIds,
  highlightRange,
  predictMode,
  onPredictClick,
  swapManipulationSelected,
  onManipulationSelect,
  onModifyGraph,
  onTreeAction,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });

  const visibleLegendItems = useMemo(() => {
    if (!beginnerMode) return LEGEND_ITEMS;
    const active = collectActiveStates(step);
    return LEGEND_ITEMS.filter((item) => active.has(item.state));
  }, [beginnerMode, step]);

  const handleWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.max(0.6, Math.min(1.8, Number((z + delta).toFixed(2)))));
  };

  const renderScene = (scene: VisualScene) => {
    switch (scene.kind) {
      case 'array':
        return (
          <ArrayRenderer
            key={scene.id}
            scene={scene}
            hoveredId={hoveredId}
            onHoverId={onHoverId}
            predictMode={predictMode}
            onPredictClick={onPredictClick}
            swapManipulationSelected={swapManipulationSelected}
            onManipulationSelect={onManipulationSelect}
            highlightRange={highlightRange}
          />
        );
      case 'linked-list':
        return (
          <LinkedListRenderer
            key={scene.id}
            scene={scene}
            hoveredId={hoveredId}
            onHoverId={onHoverId}
            predictMode={predictMode}
            onPredictClick={onPredictClick}
          />
        );
      case 'tree':
        return (
          <TreeRenderer
            key={scene.id}
            scene={scene}
            hoveredId={hoveredId}
            onHoverId={onHoverId}
            predictMode={predictMode}
            onPredictClick={onPredictClick}
            highlightIds={highlightIds}
            onInteractiveAction={onTreeAction}
          />
        );
      case 'graph':
        return (
          <GraphRenderer
            key={scene.id}
            scene={scene}
            hoveredId={hoveredId}
            onHoverId={onHoverId}
            predictMode={predictMode}
            onPredictClick={onPredictClick}
            onModifyGraph={onModifyGraph}
          />
        );
      case 'matrix':
        return (
          <MatrixRenderer
            key={scene.id}
            scene={scene}
            predictMode={predictMode}
            onPredictClick={onPredictClick}
          />
        );
      case 'special':
        return <SpecialRenderer key={scene.id} scene={scene} />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`${embedded ? '' : 'card'} ${!embedded && predictMode ? 'predict-active-frame' : ''}`}
      style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-surface)' }}
    >
      {/* Minimalist Top Legend & Canvas Controls (Dot-style legend, zero cluttered pills) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 16px',
          borderBottom: '1px solid var(--border-color)',
          background: 'var(--bg-surface)',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {visibleLegendItems.map((item) => {
            const spec = SEMANTIC_STYLE_MAP[item.state];
            return (
              <span
                key={item.state}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 2,
                    background: spec.bg,
                    border: `1.5px ${spec.borderStyle} ${spec.border}`,
                    display: 'inline-block',
                  }}
                />
                <span>{beginnerMode ? CONCISE_LABELS[item.state] : item.label}</span>
              </span>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {supportsMemoryView && (
            <button
              type="button"
              className={`btn btn-sm ${showMemoryDrawer ? 'btn-accent' : 'btn-ghost'}`}
              onClick={onToggleMemory}
              title="切换内存与栈堆视图 (快捷键 M)"
            >
              {showMemoryDrawer ? '隐藏内存视图' : '内存视图'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
            title="缩小"
          >
            <ZoomOut size={13} />
          </button>
          <span className="mono" style={{ fontSize: 11, minWidth: 34, textAlign: 'center', color: 'var(--text-muted)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))}
            title="放大"
          >
            <ZoomIn size={13} />
          </button>
          {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="恢复默认居中"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </div>

      {predictMode && (
        <div
          style={{
            padding: '8px 16px',
            background: 'var(--sem-pivot-bg)',
            borderBottom: '1px solid var(--sem-pivot-border)',
            color: 'var(--sem-pivot-text)',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          交互练习已激活：请直接点击下方图示中的目标元素作答。
        </div>
      )}

      {step?.warningBanner && (
        <div
          style={{
            padding: '8px 16px',
            background: 'var(--sem-conflict-bg)',
            borderBottom: '1px solid var(--sem-conflict-border)',
            color: 'var(--sem-conflict-text)',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          注意：{step.warningBanner}
        </div>
      )}

      {/* Clean Paper-White Visual Canvas */}
      <div
        onWheel={handleWheel}
        onMouseDown={(e) => {
          if (e.button !== 1 && !(e.button === 0 && e.altKey)) return;
          setDragging(true);
          setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        }}
        onMouseMove={(e) => {
          if (!dragging) return;
          setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        style={{
          minHeight: beginnerMode ? 310 : 285,
          padding: '20px 16px',
          overflow: 'auto',
          position: 'relative',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top center',
            transition: dragging ? 'none' : 'transform 0.15s ease',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {step ? (
            step.scenes.map(renderScene)
          ) : (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              加载图示中...
            </div>
          )}
        </div>
      </div>

      {/* Quiet Metrics Bar */}
      {step && (
        <div
          className="mono"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 16px',
            borderTop: '1px solid var(--border-color)',
            background: 'var(--bg-code)',
            fontSize: 11.5,
            color: 'var(--text-muted)',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {step.metrics.reads !== undefined ? (
              <>
                <span>
                  读取次数 <strong style={{ color: 'var(--text-primary)' }}>{step.metrics.reads}</strong>
                </span>
                {step.metrics.comparisons > 0 && (
                  <span>
                    比较次数 <strong style={{ color: 'var(--text-primary)' }}>{step.metrics.comparisons}</strong>
                  </span>
                )}
              </>
            ) : (
              <span>
                比较/访问 <strong style={{ color: 'var(--text-primary)' }}>{step.metrics.comparisons}</strong>
              </span>
            )}
            <span>
              写入/交换 <strong style={{ color: 'var(--text-primary)' }}>{step.metrics.swapsOrWrites}</strong>
            </span>
            {!beginnerMode && (
              <span>
                辅助空间 <strong style={{ color: 'var(--text-primary)' }}>{step.metrics.auxSpaceUnits}</strong>
              </span>
            )}
            {(step.metrics.cacheHits !== undefined || step.metrics.cacheMisses !== undefined) && (
              <span>
                Cache Hit/Miss <strong style={{ color: 'var(--text-primary)' }}>{step.metrics.cacheHits ?? 0}/{step.metrics.cacheMisses ?? 0}</strong>
              </span>
            )}
          </div>
          {!beginnerMode && <span>Alt+拖拽平移 · Ctrl+滚轮缩放</span>}
        </div>
      )}

      {showMemoryDrawer && <MemoryDrawer memory={step?.memory} />}
    </div>
  );
};
