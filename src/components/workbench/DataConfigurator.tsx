import React, { useEffect, useState } from 'react';
import { AlertTriangle, Play } from 'lucide-react';
import { LessonMeta } from '../../types/curriculum';
import { useAppStore } from '../../engine/appStore';

interface DataConfiguratorProps {
  lesson: LessonMeta;
  currentInput: Record<string, unknown>;
  controls: Record<string, unknown>;
  faults: Record<string, boolean>;
  onApplyInput: (nextInput: Record<string, unknown>) => void;
  onChangeControl: (key: string, val: unknown) => void;
  onToggleFault: (faultId: string, val: boolean) => void;
}

export const DataConfigurator: React.FC<DataConfiguratorProps> = ({
  lesson,
  currentInput,
  controls,
  faults,
  onApplyInput,
  onChangeControl,
  onToggleFault,
}) => {
  const { recordParticipation, learningMode } = useAppStore();
  const isBeginner = learningMode === 'beginner';
  const [jsonText, setJsonText] = useState(JSON.stringify(currentInput));
  const [quickArrayText, setQuickArrayText] = useState(
    Array.isArray(currentInput.nums)
      ? (currentInput.nums as number[]).join(', ')
      : Array.isArray(currentInput.keys)
      ? (currentInput.keys as number[]).join(', ')
      : ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setJsonText(JSON.stringify(currentInput));
    if (Array.isArray(currentInput.nums)) {
      setQuickArrayText((currentInput.nums as number[]).join(', '));
    } else if (Array.isArray(currentInput.keys)) {
      setQuickArrayText((currentInput.keys as number[]).join(', '));
    } else {
      setQuickArrayText('');
    }
    setErrorMsg(null);
  }, [currentInput, lesson.id]);

  const applyCustomJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') throw new Error('请输入有效的 JSON 对象');
      const obj = parsed as Record<string, unknown>;
      if (lesson.id === '14-1-dynamic-programming' && obj.cap !== undefined) {
        const capVal = Number(obj.cap);
        if (Number.isNaN(capVal) || capVal < 1 || capVal > 20) {
          throw new Error('背包容量 cap 需在 1 到 20 之间以保证表格清晰可读');
        }
      }
      setErrorMsg(null);
      recordParticipation('custom_input');
      onApplyInput(obj);
    } catch (err) {
      setErrorMsg(`输入校验失败：${(err as Error).message}`);
    }
  };

  const applyQuickArray = () => {
    const nums = quickArrayText
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map(Number);
    if (nums.length === 0 || nums.some((n) => Number.isNaN(n))) {
      setErrorMsg('请输入逗号分隔的有效数字序列，例如：5, 2, 9, 2, 1');
      return;
    }
    if (nums.length > 16) {
      setErrorMsg('为保持画布清晰，自定义序列建议不超过 16 个元素');
      return;
    }
    setErrorMsg(null);
    recordParticipation('custom_input');
    const key = Array.isArray(currentInput.keys) ? 'keys' : 'nums';
    onApplyInput({ ...currentInput, [key]: nums });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Controls */}
      {lesson.controls.length > 0 && (
        <div className="card" style={{ padding: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>演进视角与参数控制</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {lesson.controls.map((c) => (
              <div key={c.key} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{c.label}</label>
                {c.type === 'select' && c.options && (
                  <select
                    value={String(controls[c.key] ?? c.defaultValue)}
                    onChange={(e) => onChangeControl(c.key, e.target.value)}
                    style={{
                      padding: '5px 8px',
                      borderRadius: 7,
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  >
                    {c.options.map((op) => (
                      <option key={op.value} value={op.value}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Presets & Edge cases */}
      <div className="card" style={{ padding: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>输入数据预设与边界用例</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {lesson.presets.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn btn-sm"
              style={{
                borderColor: p.isEdgeCase ? 'var(--sem-swap-border)' : undefined,
                color: p.isEdgeCase ? 'var(--sem-swap-text)' : undefined,
              }}
              onClick={() => {
                recordParticipation('custom_input');
                onApplyInput(p.input);
              }}
            >
              {p.name}
              {p.isEdgeCase ? '（边界）' : ''}
            </button>
          ))}
        </div>

        {(Array.isArray(currentInput.nums) || Array.isArray(currentInput.keys)) && (
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 3 }}>快速输入序列 (逗号分隔)</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                value={quickArrayText}
                onChange={(e) => setQuickArrayText(e.target.value)}
                className="mono"
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  borderRadius: 7,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                }}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={applyQuickArray}>
                <Play size={12} />
                应用
              </button>
            </div>
          </div>
        )}

        {!isBeginner && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ fontSize: 11, color: 'var(--text-muted)', cursor: 'pointer' }}>高级：JSON 原始输入编辑</summary>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={2}
              className="mono"
              style={{
                width: '100%',
                marginTop: 6,
                padding: 6,
                borderRadius: 7,
                border: '1px solid var(--border-color)',
                background: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: 11,
              }}
            />
            <button type="button" className="btn btn-sm" onClick={applyCustomJson} style={{ marginTop: 4 }}>
              校验并注入 JSON
            </button>
          </details>
        )}

        {errorMsg && (
          <div style={{ marginTop: 6, fontSize: 11, color: 'var(--sem-conflict-text)', fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}
      </div>

      {/* Fault Injection / Destructive Experiments */}
      {lesson.faultToggles.length > 0 && (
        <div
          className="card"
          style={{
            padding: 10,
            borderColor: 'var(--sem-conflict-border)',
            background: 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--sem-conflict-text)', marginBottom: 6 }}>
            <AlertTriangle size={14} />
            {isBeginner ? '边界与错误对照' : '破坏性反例实验开关'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {lesson.faultToggles.map((ft) => (
              <label key={ft.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={Boolean(faults[ft.id])}
                  onChange={(e) => onToggleFault(ft.id, e.target.checked)}
                  style={{ marginTop: 2 }}
                />
                <div>
                  <div style={{ fontWeight: 600 }}>{ft.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ft.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
