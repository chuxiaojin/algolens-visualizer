import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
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

export const TimelineBar: React.FC = () => {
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
  const { recordParticipation } = useAppStore();

  const total = steps.length;
  const markers = timeline.getSemanticMarkers();

  return (
    <div className="card" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Scrubber with Semantic Event Markers */}
      <div style={{ position: 'relative', paddingTop: 8 }}>
        <input
          aria-label="算法执行时间轴"
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={currentIndex}
          onChange={(e) => seekTo(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
        />
        {total > 1 && (
          <div style={{ position: 'relative', height: 8, marginTop: -2 }}>
            {markers.map((m) => (
              <button
                key={m.stepIndex}
                type="button"
                title={`第 ${m.stepIndex + 1} 步 [${m.tag}]: ${m.label}`}
                onClick={() => seekTo(m.stepIndex)}
                style={{
                  position: 'absolute',
                  left: `${(m.stepIndex / Math.max(1, total - 1)) * 100}%`,
                  transform: 'translateX(-50%)',
                  width: 7,
                  height: 7,
                  padding: 0,
                  borderRadius: '50%',
                  border: 'none',
                  cursor: 'pointer',
                  background: MARKER_COLOR[m.tag] ?? 'var(--accent)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Controls Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={reset} title="重置 (Home / R)">
            <RotateCcw size={13} />
          </button>
          <button type="button" className="btn btn-sm" onClick={prevSemanticStep} disabled={currentIndex <= 0} title="上一关键步 (Shift+←)">
            <Rewind size={13} />
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              recordParticipation('step_backward');
              stepBackward();
            }}
            disabled={currentIndex <= 0}
            title="单步后退 (←)"
          >
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={togglePlay} title="播放/暂停 (Space)">
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            <span>{isPlaying ? '暂停' : '播放'}</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={stepForward} disabled={currentIndex >= total - 1} title="单步前进 (→)">
            <ChevronRight size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={nextSemanticStep} disabled={currentIndex >= total - 1} title="下一关键步 (Shift+→)">
            <FastForward size={13} />
          </button>
          <button type="button" className="btn btn-sm" onClick={goToEnd} disabled={currentIndex >= total - 1} title="跳到末帧">
            <SkipForward size={13} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
            第 {total === 0 ? 0 : currentIndex + 1} / {total} 步
          </span>

          <div style={{ display: 'flex', gap: 2 }}>
            <button
              type="button"
              className={`btn btn-sm ${granularity === 'micro' ? 'btn-primary' : ''}`}
              onClick={() => setGranularity('micro')}
              title="逐行微步"
            >
              逐行微步
            </button>
            <button
              type="button"
              className={`btn btn-sm ${granularity === 'major' ? 'btn-primary' : ''}`}
              onClick={() => setGranularity('major')}
              title="只停留在关键语义步骤"
            >
              关键步
            </button>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${predictPauseEnabled ? 'btn-primary' : ''}`}
            onClick={togglePredictPause}
            title="播放至关键分支时自动暂停并弹出预测下一步挑战"
          >
            🎯 预测暂停: {predictPauseEnabled ? '开' : '关'}
          </button>

          <select
            aria-label="播放倍速"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="mono"
            style={{
              padding: '3px 6px',
              borderRadius: 6,
              border: '1px solid var(--border-color)',
              background: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: 12,
            }}
          >
            {[0.25, 0.5, 1, 2, 4].map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>

          <input
            type="text"
            value={conditionBreakpoint}
            onChange={(e) => setConditionBreakpoint(e.target.value)}
            placeholder="条件断点如 i>j"
            title="播放时满足条件表达式自动暂停，例如 i>j 或 c==4"
            className="mono"
            style={{
              width: 118,
              padding: '3px 7px',
              borderRadius: 6,
              border: '1px solid var(--border-color)',
              background: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: 11,
            }}
          />
        </div>
      </div>
    </div>
  );
};
