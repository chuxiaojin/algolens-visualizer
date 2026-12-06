import React, { useState } from 'react';
import { Sparkles, Send, X } from 'lucide-react';
import { StepSnapshot } from '../../types/trace';
import { useAppStore } from '../../engine/appStore';

interface AiTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  lessonId: string;
  lessonTitle: string;
  step: StepSnapshot | undefined;
  codeLines: string[];
}

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({
  open,
  onClose,
  lessonId,
  lessonTitle,
  step,
  codeLines,
}) => {
  const { profile } = useAppStore();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<{ answer: string; contextDigest: string; mode?: 'rule' | 'llm' } | null>(null);

  if (!open) return null;

  const activeLine = step?.lineMap?.[profile.preferredLang] ?? 1;
  const codeLineText = codeLines[activeLine - 1] ?? '';

  const askTutor = async (customQ?: string) => {
    setLoading(true);
    try {
      const resp = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId,
          lessonTitle,
          language: profile.preferredLang,
          question: customQ ?? question,
          step,
          codeLineText,
        }),
      });
      const data = await resp.json();
      setReply(data);
    } catch {
      setReply({
        contextDigest: `${lessonTitle} · L${activeLine}`,
        answer: `**当前步骤说明**：${step?.explanation ?? '暂无'}\n\n请结合变量窗实时快照与单步回退对比前后变化。`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="card"
      style={{
        padding: 12,
        borderColor: 'var(--sem-pivot-border)',
        background: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--sem-pivot-text)', fontWeight: 700, fontSize: 13 }}>
          <Sparkles size={15} />
          <span>步骤讲解助手</span>
          <span className="badge" style={{ fontSize: 10 }}>
            {reply?.mode === 'llm' ? 'LLM 在线模型' : '规则诊断引擎'}
          </span>
        </div>
        <button type="button" className="btn btn-sm" onClick={onClose}>
          <X size={13} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => askTutor('请结合当前变量和数组状态解释这一步')} disabled={loading}>
          {loading ? '分析现场中...' : '✨ 一键解释这一步'}
        </button>
        {lessonId === '14-1-dynamic-programming' && (
          <button type="button" className="btn btn-sm" onClick={() => askTutor('为什么一维 0-1 背包内层循环要倒序？')} disabled={loading}>
            为什么倒序遍历？
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="针对当前这一步提问..."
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
        <button type="button" className="btn btn-sm" onClick={() => askTutor()} disabled={loading}>
          <Send size={13} />
        </button>
      </div>

      {reply && (
        <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-subtle)', fontSize: 12, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
          <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 6 }}>
            已打包现场上下文：{reply.contextDigest}
          </div>
          {reply.answer}
        </div>
      )}
    </div>
  );
};
