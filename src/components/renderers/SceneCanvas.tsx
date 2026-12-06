import React, { useState } from 'react';
import { Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { StepSnapshot, VisualScene } from '../../types/trace';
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

export const SceneCanvas: React.FC<SceneCanvasProps> = ({
  step,
  hoveredId,
  onHoverId,
  showMemoryDrawer,
  supportsMemoryView,
  onToggleMemory,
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
  const [compactLegend, setCompactLegend] = useState(false);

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
    <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Top Semantic Legend & Canvas Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '8px 12px',
          borderBottom: '1px solid var(--border-color)',
          background: 'var(--bg-subtle)',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setCompactLegend((v) => !v)}
            title="折叠/展开图例"
          >
            图例 {compactLegend ? '▸' : '▾'}
          </button>
          {!compactLegend &&
            LEGEND_ITEMS.map((item) => {
              const spec = SEMANTIC_STYLE_MAP[item.state];
              return (
                <span
                  key={item.state}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 11,
                    padding: '2px 7px',
                    borderRadius: 6,
                    background: spec.bg,
                    border: `1px ${spec.borderStyle} ${spec.border}`,
                    color: spec.text,
                    opacity: spec.opacity ?? 1,
                  }}
                >
                  <strong className="mono">{item.symbol}</strong>
                  <span>{item.label}</span>
                </span>
              );
            })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {supportsMemoryView && (
            <button
              type="button"
              className={`btn btn-sm ${showMemoryDrawer ? 'btn-primary' : ''}`}
              onClick={onToggleMemory}
              title="切换标准/底层内存视角 (快捷键 M)"
            >
              {showMemoryDrawer ? '隐藏内存视图 (M)' : '内存与栈堆 (M)'}
            </button>
          )}
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))} title="缩小">
            <ZoomOut size={13} />
          </button>
          <span className="mono" style={{ fontSize: 11, minWidth: 38, textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))} title="放大">
            <ZoomIn size={13} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            title="居中适配 Fit to View"
          >
            <RotateCcw size={13} />
            适配
          </button>
        </div>
      </div>

      {predictMode && (
        <div
          style={{
            padding: '7px 12px',
            background: 'var(--sem-pivot-bg)',
            borderBottom: '1px solid var(--sem-pivot-border)',
            color: 'var(--sem-pivot-text)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          🎯 预测下一步交互已激活：请直接点击下方画布中的目标元素作答！
        </div>
      )}

      {step?.warningBanner && (
        <div
          style={{
            padding: '8px 12px',
            background: 'var(--sem-conflict-bg)',
            borderBottom: '1px solid var(--sem-conflict-border)',
            color: 'var(--sem-conflict-text)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          ⚠ {step.warningBanner}
        </div>
      )}

      {/* Main Zoom/Pan Canvas Viewport */}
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
          minHeight: 280,
          padding: 8,
          overflow: 'auto',
          position: 'relative',
        }}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'top center',
            transition: dragging ? 'none' : 'transform 0.15s ease',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {step ? step.scenes.map(renderScene) : <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>加载可视化引擎中...</div>}
        </div>
      </div>

      {/* Metrics Footer */}
      {step && (
        <div
          className="mono"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '6px 12px',
            borderTop: '1px solid var(--border-color)',
            background: 'var(--bg-subtle)',
            fontSize: 11,
            color: 'var(--text-secondary)',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', gap: 14 }}>
            {step.metrics.reads !== undefined ? (
              <>
                <span>读取次数: <strong>{step.metrics.reads}</strong></span>
                {step.metrics.comparisons > 0 && (
                  <span>比较次数: <strong>{step.metrics.comparisons}</strong></span>
                )}
              </>
            ) : (
              <span>比较/访问次数: <strong>{step.metrics.comparisons}</strong></span>
            )}
            <span>写入/交换次数: <strong>{step.metrics.swapsOrWrites}</strong></span>
            <span>辅助空间单元: <strong>{step.metrics.auxSpaceUnits}</strong></span>
            {(step.metrics.cacheHits !== undefined || step.metrics.cacheMisses !== undefined) && (
              <span>
                Cache Hit/Miss: <strong>{step.metrics.cacheHits ?? 0}</strong> / <strong>{step.metrics.cacheMisses ?? 0}</strong>
              </span>
            )}
          </div>
          <span style={{ color: 'var(--text-muted)' }}>Alt+拖拽平移 · Ctrl+滚轮缩放</span>
        </div>
      )}

      {showMemoryDrawer && <MemoryDrawer memory={step?.memory} />}
    </div>
  );
};
