import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  FastForward,
  Rewind,
} from 'lucide-react';
import { usePlayerStore } from '../../engine/playerStore';
import { useAppStore } from '../../engine/appStore';

const MARKER_COLOR: Record<string, string> = {
  swap: 'var(--sem-swap-border)',
  rehash: 'var(--sem-pivot-border)',
  rotate: 'var(--sem-pivot-border)',
  prune: 'var(--sem-conflict-border)',
  warning: 'var(--sem-conflict-border)',
  found: 'var(--sem-done-border)',
  dp_fill: 'var(--sem-compare-border)',
};

export const TimelineBar: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const {
    steps,
    timeline,
    currentIndex,
    isPlaying,
    speed,
    granularity,
    predictPauseEnabled,
    conditionBreakpoint,
    togglePlay,
    stepForward,
    stepBackward,
    nextSemanticStep,
    prevSemanticStep,
    seekTo,
    reset,
    goToEnd,
    setSpeed,
    setGranularity,
    togglePredictPause,
    setConditionBreakpoint,
  } = usePlayerStore();
  const { recordParticipation, learningMode } = useAppStore();

  const isBeginner = learningMode === 'beginner';
  const total = steps.length;
  const markers = timeline.getSemanticMarkers();

  return (
    <div
      className={embedded ? '' : 'card'}
      style={{
        padding: embedded ? '10px 16px 12px' : '10px 14px',
        borderTop: embedded ? '1px solid var(--border-color)' : undefined,
        background: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {/* Scrubber with Subtle Semantic Event Markers */}
      <div style={{ position: 'relative', paddingTop: 2 }}>
        <input
          aria-label="算法执行时间轴"
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={currentIndex}
          onChange={(e) => seekTo(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--text-primary)', cursor: 'pointer' }}
        />
        {total > 1 && (
          <div style={{ position: 'relative', height: 7, marginTop: -3 }}>
            {markers.map((m) => (
              <button
                key={m.stepIndex}
                type="button"
                title={`第 ${m.stepIndex + 1} 步：${m.label}`}
                onClick={() => seekTo(m.stepIndex)}
                style={{
                  position: 'absolute',
                  left: `${(m.stepIndex / Math.max(1, total - 1)) * 100}%`,
                  transform: 'translateX(-50%)',
                  width: 6,
                  height: 6,
                  padding: 0,
                  borderRadius: '50%',
                  border: 'none',
                  cursor: 'pointer',
                  background: MARKER_COLOR[m.tag] ?? 'var(--text-muted)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Controls Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-ghost" onClick={reset} title="回到第 1 步 (R)">
            <RotateCcw size={13} />
          </button>

          {!isBeginner && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={prevSemanticStep} disabled={currentIndex <= 0} title="上一关键步 (Shift+←)">
              <Rewind size={13} />
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              recordParticipation('step_backward');
              stepBackward();
            }}
            disabled={currentIndex <= 0}
            title="上一步 (←)"
          >
            <ChevronLeft size={14} />
            {isBeginner && <span>上一步</span>}
          </button>

          <button
            type="button"
            className="btn btn-sm btn-primary"
            style={{ padding: '5px 14px', fontWeight: 600 }}
            onClick={togglePlay}
            title="播放 / 暂停 (Space)"
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? '暂停' : currentIndex >= total - 1 && total > 0 ? '重播' : '播放'}</span>
          </button>

          <button type="button" className="btn btn-sm" onClick={stepForward} disabled={currentIndex >= total - 1} title="下一步 (→)">
            {isBeginner && <span>下一步</span>}
            <ChevronRight size={14} />
          </button>

          {!isBeginner && (
            <>
              <button type="button" className="btn btn-sm btn-ghost" onClick={nextSemanticStep} disabled={currentIndex >= total - 1} title="下一关键步 (Shift+→)">
                <FastForward size={13} />
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={goToEnd} disabled={currentIndex >= total - 1} title="跳到末帧">
                <SkipForward size={13} />
              </button>
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {total === 0 ? '0 / 0' : `${currentIndex + 1} / ${total}`}
          </span>

          {!isBeginner && (
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-item ${granularity === 'micro' ? 'segmented-item-active' : ''}`}
                onClick={() => setGranularity('micro')}
              >
                逐行
              </button>
              <button
                type="button"
                className={`segmented-item ${granularity === 'major' ? 'segmented-item-active' : ''}`}
                onClick={() => setGranularity('major')}
              >
                关键步
              </button>
            </div>
          )}

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              userSelect: 'none',
            }}
            title="在关键分支处自动暂停并弹出互动提问"
          >
            <input type="checkbox" checked={predictPauseEnabled} onChange={togglePredictPause} />
            步骤提问
          </label>

          <select
            aria-label="播放倍速"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="mono"
            style={{
              padding: '3px 7px',
              borderRadius: 6,
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {[0.25, 0.5, 1, 2, 4].map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>

          {!isBeginner && (
            <input
              type="text"
              value={conditionBreakpoint}
              onChange={(e) => setConditionBreakpoint(e.target.value)}
              placeholder="条件断点如 i>j"
              title="播放时满足条件表达式自动暂停，例如 i>j 或 c==4"
              className="mono"
              style={{
                width: 112,
                padding: '3px 7px',
                borderRadius: 6,
                border: '1px solid var(--border-color)',
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: 11.5,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
