import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { ExerciseItem } from '../../types/curriculum';
import { useAppStore } from '../../engine/appStore';

export function evaluatePredictAnswer(
  ex: ExerciseItem,
  clickedTargetId: string
): { ok: boolean; accepted: string[] } {
  const accepted =
    ex.expectedTargetIds && ex.expectedTargetIds.length > 0
      ? ex.expectedTargetIds
      : ex.expectedTargetId !== undefined
      ? [ex.expectedTargetId]
      : [];
  return {
    ok: accepted.includes(clickedTargetId),
    accepted,
  };
}

/**
 * 规范化代码填空判题器：支持等价表达式（如 `c > 0`、`c >= 1`、`--c`、`c -= 1`）并识别典型反例错误（如 `c++`）
 */
export function evaluateCodeFillAnswer(
  ex: ExerciseItem,
  rawInput: string
): { ok: boolean; feedback: string } {
  const trimmed = rawInput.trim();
  const compact = trimmed.replace(/\s+/g, '');
  if (!compact) {
    return { ok: false, feedback: `请输入补全代码。提示：${ex.explanation}` };
  }

  // 1. 0-1 背包一维滚动数组倒序循环专项规范化判定
  if (ex.id === 'ex-14-1-fill') {
    if (/c\+\+|c\+=1|\+\+c/.test(compact) || /c<=cap/.test(compact)) {
      return {
        ok: false,
        feedback: `检测到正序递增循环 (${trimmed})！正序会导致同一物品在本轮被重复选取并退化为完全背包，必须倒序遍历。`,
      };
    }
    const backwardPattern =
      /^for\((?:int)?c=cap;(?:c>=1|c>0|c>=wgt\[i-1\]);(?:c--|c-=1|--c)\)\{?$/;
    if (backwardPattern.test(compact)) {
      return { ok: true, feedback: `验证通过！${ex.explanation}` };
    }
  }

  // 2. 环形队列 rear 公式规范化判定
  if (ex.id === 'ex-05-1-fill') {
    const normalized = compact.replace(/^(?:int)?rear=/, '').replace(/;$/, '');
    if (
      normalized === '(front+queSize)%capacity' ||
      normalized === '(queSize+front)%capacity'
    ) {
      return { ok: true, feedback: `验证通过！${ex.explanation}` };
    }
  }

  // 3. 链表插入顺序规范化判定
  if (ex.id === 'ex-04-2-fill') {
    const normalized = compact.replace(/;$/, '');
    if (normalized === 'P->next=n1' || normalized === 'P.next=n1' || normalized === 'P->next=n0->next' || normalized === 'P.next=n0.next') {
      return { ok: true, feedback: `验证通过！${ex.explanation}` };
    }
  }

  const matched = (ex.acceptedAnswers ?? []).some((a) => a.replace(/\s+/g, '') === compact);
  return {
    ok: matched,
    feedback: matched ? `验证通过！${ex.explanation}` : `代码尚不准确。提示：${ex.explanation}`,
  };
}

interface ExerciseOverlayProps {
  exercises: ExerciseItem[];
  currentStepIndex: number;
  predictArmedExerciseId: string | null;
  onArmPredictMode: (exercise: ExerciseItem | null) => void;
  lastPredictTarget: string | null;
  onClearPredictTarget: () => void;
  onCompletedLesson?: () => void;
}

export const ExerciseOverlay: React.FC<ExerciseOverlayProps> = ({
  exercises,
  currentStepIndex,
  predictArmedExerciseId,
  onArmPredictMode,
  lastPredictTarget,
  onClearPredictTarget,
  onCompletedLesson,
}) => {
  const { recordAttempt } = useAppStore();
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>({});
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});
  const [dpInputs, setDpInputs] = useState<Record<string, string>>({});
  const [swapState, setSwapState] = useState<Record<string, number[]>>({});
  const [swapSelected, setSwapSelected] = useState<Record<string, number[]>>({});
  const [results, setResults] = useState<Record<string, { ok: boolean; msg: string; attempts: number }>>({});

  const submitAnswer = (ex: ExerciseItem, userAnswer: string, ok: boolean, msg: string) => {
    const prevAttempts = results[ex.id]?.attempts ?? 0;
    const nextAttempts = prevAttempts + 1;
    setResults((r) => ({ ...r, [ex.id]: { ok, msg, attempts: nextAttempts } }));
    recordAttempt({
      exerciseId: ex.id,
      lessonId: ex.lessonId,
      title: ex.title,
      prompt: ex.prompt,
      userAnswer,
      isCorrect: ok,
      explanation: ex.explanation,
      stepIndex: currentStepIndex,
      isPredictType: ex.type === 'predict_next_step',
      attemptNum: nextAttempts,
    });
    if (ok) {
      onCompletedLesson?.();
    }
  };

  React.useEffect(() => {
    if (!predictArmedExerciseId || !lastPredictTarget) return;
    const ex = exercises.find((e) => e.id === predictArmedExerciseId);
    if (!ex) return;
    const { ok, accepted } = evaluatePredictAnswer(ex, lastPredictTarget);
    const answerHint =
      accepted.length > 1
        ? `正确答案可为 ${accepted.map((x) => `"${x}"`).join(' 或 ')}`
        : `但正确答案应为 "${accepted[0] ?? ex.expectedTargetId ?? ''}"`;
    submitAnswer(
      ex,
      `点击画布目标=${lastPredictTarget}`,
      ok,
      ok
        ? `回答正确！${ex.explanation}`
        : `你点击了 "${lastPredictTarget}"，${answerHint}。${ex.explanation}`
    );
    onClearPredictTarget();
    onArmPredictMode(null);
  }, [lastPredictTarget, predictArmedExerciseId]);

  if (exercises.length === 0) {
    return <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>本节暂无随堂微测验。</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {exercises.map((ex) => {
        const res = results[ex.id];
        return (
          <div key={ex.id} className="card" style={{ padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 13 }}>{ex.title}</strong>
              <span className="badge">
                {ex.type === 'predict_next_step'
                  ? '预测下一步'
                  : ex.type === 'interactive_manipulation'
                  ? '动手推演'
                  : ex.type === 'code_fill'
                  ? '关键行填空'
                  : '概念辨析'}
              </span>
            </div>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--text-secondary)' }}>{ex.prompt}</p>

            {ex.type === 'predict_next_step' && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${predictArmedExerciseId === ex.id ? 'btn-primary' : ''}`}
                  onClick={() => onArmPredictMode(predictArmedExerciseId === ex.id ? null : ex)}
                >
                  <HelpCircle size={13} />
                  {predictArmedExerciseId === ex.id ? '请在上方画布点击目标...' : '激活画布点击作答'}
                </button>
              </div>
            )}

            {ex.type === 'multiple_choice' && ex.options && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {ex.options.map((op) => {
                  const chosen = selectedChoices[ex.id] === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      className={`btn btn-sm ${chosen ? 'btn-primary' : ''}`}
                      style={{ justifyContent: 'flex-start', textAlign: 'left', whiteSpace: 'normal' }}
                      onClick={() => {
                        setSelectedChoices((s) => ({ ...s, [ex.id]: op.id }));
                        const ok = op.id === ex.correctOptionId;
                        submitAnswer(
                          ex,
                          op.text,
                          ok,
                          ok
                            ? `回答正确！${ex.explanation}`
                            : `错因提示：${op.wrongReason ?? '请重新核对状态变化'}。${ex.explanation}`
                        );
                      }}
                    >
                      <span className="mono" style={{ fontWeight: 700 }}>{op.id.toUpperCase()}.</span>
                      <span>{op.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {ex.type === 'code_fill' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <pre
                  className="mono"
                  style={{
                    margin: 0,
                    padding: 8,
                    borderRadius: 8,
                    background: 'var(--bg-subtle)',
                    fontSize: 11,
                    overflowX: 'auto',
                  }}
                >
                  {ex.codeBefore}
                  {'\n'}
                  {'>>> [ 在下方补全这一行 ] <<<'}
                  {'\n'}
                  {ex.codeAfter}
                </pre>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    value={codeInputs[ex.id] ?? ''}
                    onChange={(e) => setCodeInputs((c) => ({ ...c, [ex.id]: e.target.value }))}
                    placeholder={ex.placeholder ?? '输入补全代码'}
                    className="mono"
                    style={{
                      flex: 1,
                      padding: '5px 8px',
                      borderRadius: 7,
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                      fontSize: 12,
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      const val = (codeInputs[ex.id] ?? '').trim();
                      const verdict = evaluateCodeFillAnswer(ex, val);
                      submitAnswer(ex, val || '(空)', verdict.ok, verdict.feedback);
                    }}
                  >
                    动画验证
                  </button>
                </div>
              </div>
            )}

            {ex.type === 'interactive_manipulation' && ex.manipulationMode === 'choose_rotation' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {((ex.manipulationData?.choices as { id: string; label: string }[]) ?? []).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const ok = ch.id === ex.manipulationData?.correctChoice;
                      submitAnswer(
                        ex,
                        ch.label,
                        ok,
                        ok ? `旋转方向正确！${ex.explanation}` : `旋转策略有误。${ex.explanation}`
                      );
                    }}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            )}

            {ex.type === 'interactive_manipulation' && ex.manipulationMode === 'fill_dp_cell' && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 12 }}>
                  {(ex.manipulationData?.cellLabel as string) ?? 'dp[i][c]'} =
                </span>
                <input
                  type="text"
                  value={dpInputs[ex.id] ?? ''}
                  onChange={(e) => setDpInputs((d) => ({ ...d, [ex.id]: e.target.value }))}
                  placeholder="输入数值"
                  className="mono"
                  style={{
                    width: 100,
                    padding: '4px 8px',
                    borderRadius: 7,
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                    fontSize: 12,
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const val = (dpInputs[ex.id] ?? '').trim();
                    const ok = val === String(ex.manipulationData?.expectedValue);
                    submitAnswer(ex, val, ok, ok ? `填写正确！${ex.explanation}` : `计算有误，再核对一下转移来源：${ex.explanation}`);
                  }}
                >
                  提交推演
                </button>
              </div>
            )}

            {ex.type === 'interactive_manipulation' && ex.manipulationMode === 'swap_array' && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                {(swapState[ex.id] ?? (ex.manipulationData?.initial as number[]) ?? []).map((v, idx) => {
                  const sel = (swapSelected[ex.id] ?? []).includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`btn btn-sm mono ${sel ? 'btn-primary' : ''}`}
                      onClick={() => {
                        const cur = swapSelected[ex.id] ?? [];
                        const next = cur.includes(idx) ? cur.filter((x) => x !== idx) : [...cur, idx];
                        if (next.length === 2) {
                          const [a, b] = next.sort((x, y) => x - y);
                          const arr = [...(swapState[ex.id] ?? (ex.manipulationData?.initial as number[]))];
                          [arr[a], arr[b]] = [arr[b], arr[a]];
                          setSwapState((s) => ({ ...s, [ex.id]: arr }));
                          setSwapSelected((s) => ({ ...s, [ex.id]: [] }));
                          const expected = (ex.manipulationData?.expectedPair as string[]) ?? ['0', '1'];
                          const ok = String(a) === expected[0] && String(b) === expected[1];
                          submitAnswer(
                            ex,
                            `交换 [${a}] 与 [${b}]`,
                            ok,
                            ok ? `操作正确！${ex.explanation}` : `交换下标 [${a}, ${b}] 并非当前首对逆序相邻元素。${ex.explanation}`
                          );
                        } else {
                          setSwapSelected((s) => ({ ...s, [ex.id]: next }));
                        }
                      }}
                    >
                      [{idx}]={v}
                    </button>
                  );
                })}
              </div>
            )}

            {res && (
              <div
                style={{
                  marginTop: 8,
                  padding: '6px 10px',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 6,
                  fontSize: 12,
                  background: res.ok ? 'var(--sem-done-bg)' : 'var(--sem-conflict-bg)',
                  border: `1px solid ${res.ok ? 'var(--sem-done-border)' : 'var(--sem-conflict-border)'}`,
                  color: res.ok ? 'var(--sem-done-text)' : 'var(--sem-conflict-text)',
                }}
              >
                {res.ok ? <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} /> : <XCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />}
                <span>{res.msg}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
