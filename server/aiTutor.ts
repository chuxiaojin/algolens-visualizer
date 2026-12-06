import { StepSnapshot } from '../src/types/trace';

export interface AiExplainRequest {
  lessonId: string;
  lessonTitle: string;
  language: string;
  question?: string;
  step?: StepSnapshot;
  codeLineText?: string;
}

export async function buildContextualExplanation(req: AiExplainRequest): Promise<{
  answer: string;
  contextDigest: string;
  mode: 'rule' | 'llm';
}> {
  const step = req.step;
  const line = step?.lineMap?.[req.language as keyof typeof step.lineMap] ?? 1;
  const changedVars = (step?.variables ?? []).filter((v) => v.changed);
  const allVarsSummary = (step?.variables ?? []).map((v) => `${v.name}=${v.value}`).join(', ');
  const stackDepth = step?.callStack?.length ?? 0;

  const contextDigest = `专题=${req.lessonTitle} | 语言=${req.language} | 行号=L${line} | 栈深=${stackDepth} | 变量=[${allVarsSummary || '无'}]`;

  // 若显式配置了外部 LLM Key，则调用外部模型生成增强解释；否则诚实使用本地运行态规则引擎
  const apiKey = process.env.ALGOLENS_LLM_API_KEY;
  const apiBase = process.env.ALGOLENS_LLM_BASE_URL || 'https://api.openai.com/v1';
  const modelName = process.env.ALGOLENS_LLM_MODEL || 'gpt-4o-mini';

  if (apiKey) {
    try {
      const resp = await fetch(`${apiBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          messages: [
            {
              role: 'system',
              content: '你是 AlgoLens 算法可视化教学助教。请结合用户提供的当前执行行、变量快照与调用栈状态，用简体中文给出简明精准的解释。',
            },
            {
              role: 'user',
              content: `现场信息：${contextDigest}\n当前代码行：${req.codeLineText ?? ''}\n步骤说明：${step?.explanation ?? ''}\n用户问题：${req.question ?? '请解释当前这一步发生了什么'}`,
            },
          ],
          temperature: 0.3,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.choices?.[0]?.message?.content;
        if (text) {
          return { answer: String(text), contextDigest, mode: 'llm' };
        }
      }
    } catch {
      // fall back to rule-based engine
    }
  }

  const lines: string[] = [];
  lines.push(`**📍 当前执行现场（第 ${line} 行）**：${req.codeLineText ? `\`${req.codeLineText.trim()}\`` : ''}`);
  if (step?.explanation) {
    lines.push(`- **动作解析**：${step.explanation}`);
  }
  if (changedVars.length > 0) {
    lines.push(
      `- **本步变量变化**：${changedVars
        .map((v) => `\`${v.name}\` 从 \`${v.prevValue ?? '?'}\` 变为 \`${v.value}\``)
        .join('；')}`
    );
  } else if (allVarsSummary) {
    lines.push(`- **当前关键变量**：${allVarsSummary}`);
  }

  if (req.lessonId === '14-1-dynamic-programming') {
    const cVar = step?.variables.find((v) => v.name === 'c')?.value;
    const wVar = step?.variables.find((v) => v.name === 'wgt_i')?.value;
    const orderVar = step?.variables.find((v) => v.name === 'order')?.value;
    if (orderVar?.includes('正序') || req.question?.includes('倒序') || req.question?.includes('正序')) {
      lines.push(
        `- **为什么 0-1 背包一维优化必须倒序遍历？**：当内层正序从小到大枚举容量 \`c\` 时，在计算 \`dp[c]\` 之前，左边的 \`dp[c - wgt[i-1]]\` 已经在**本轮**被当前物品更新过；若后续又选一次，同一物品就会被重复放入多次（退化为完全背包）。倒序 \`cap → 1\` 能确保读取的 \`dp[c - w]\` 仍是上一行的旧状态。`
      );
    } else if (cVar && wVar) {
      lines.push(
        `- **状态转移直觉**：当前正在决策容量 \`c=${cVar}\`、物品重量 \`w=${wVar}\`，本质是在“不放当前物品直接继承旧值”与“腾出 \`${wVar}\` 空间换取当前物品价值”之间取最大值。`
      );
    }
  } else if (req.lessonId === '10-1-binary-search') {
    const iVar = step?.variables.find((v) => v.name === 'i')?.value;
    const jVar = step?.variables.find((v) => v.name === 'j')?.value;
    const mVar = step?.variables.find((v) => v.name === 'm')?.value;
    lines.push(
      `- **区间收缩解析**：当前左右边界 \`i=${iVar ?? '?'}, j=${jVar ?? '?'}\`，中点 \`m=${mVar ?? '?'}\`。令 \`i = m + 1\` 而不是 \`i = m\`，是因为当区间缩至相邻 2 个元素时 \`m\` 向下取整等于 \`i\`，若不跳过 \`m\` 会触发无限原地死循环。`
    );
  } else if (req.lessonId === '04-2-linked-list') {
    lines.push(
      `- **指针改接安全法则**：链表插入必须“**先连后继、再断前驱**”。先改写 \`n0->next = P\` 会丢失原后继节点地址导致内存泄漏。`
    );
  } else if (stackDepth > 0) {
    const top = step!.callStack[stackDepth - 1];
    lines.push(
      `- **调用栈状态**：当前共有 ${stackDepth} 层栈帧，栈顶为 \`${top.fnName}(${top.args})\`。每个栈帧都独立持有自己的局部变量副本。`
    );
  }

  if (step?.warningBanner) {
    lines.push(`- **⚠️ 警报诊断**：${step.warningBanner}`);
  }

  if (req.question && req.question.trim()) {
    lines.push(`- **追问指引（${req.question.trim()}）**：建议结合变量监视 Diff 与单步后退 (←) 对比前后两帧画布变化验证该条件分支。`);
  }

  return {
    answer: lines.join('\n'),
    contextDigest,
    mode: 'rule',
  };
}
