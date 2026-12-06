import React, { useEffect, useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import { Play, MessageSquareText, RotateCcw, Code2 } from 'lucide-react';
import { useAppStore } from '../../engine/appStore';
import { usePlayerStore } from '../../engine/playerStore';
import { runJsInWorkerSandbox } from '../../engine/workerSandbox';
import { LanguageId } from '../../types/trace';

// 使用本地安装的 monaco-editor 包，禁止访问外部 CDN
(globalThis as unknown as { MonacoEnvironment?: unknown }).MonacoEnvironment = {
  getWorker: () => new editorWorker(),
};
loader.config({ monaco });

interface CodeSyncPanelProps {
  lessonId: string;
  currentInput: Record<string, unknown>;
}

function getLessonSandboxStarter(
  lessonId: string,
  lang: 'cpp' | 'python' | 'javascript',
  input: Record<string, unknown>
): string {
  const nums = Array.isArray(input.nums) ? input.nums.join(', ') : '5, 2, 8, 1, 4';
  if (lang === 'javascript') {
    if (lessonId === '10-1-binary-search') {
      return `// 浏览器 JS 零插桩自动追踪沙盒（修改条件或 i=m+1 后点击“沙盒运行”）
const nums = al.trackArray([${Array.isArray(input.nums) ? [...(input.nums as number[])].sort((a, b) => a - b).join(', ') : '1, 3, 6, 6, 12, 15'}], '二分查找');
const target = ${Number(input.target ?? 6)};
let i = 0, j = nums.length - 1;
while (i <= j) {
  const m = i + Math.floor((j - i) / 2);
  al.watch({ i, j, m, midVal: nums[m], target });
  if (nums[m] < target) i = m + 1;
  else if (nums[m] > target) j = m - 1;
  else break;
}`;
    }
    if (lessonId === '14-1-dynamic-programming') {
      return `// 浏览器 JS 零插桩自动追踪沙盒：尝试把 c-- 改成 c++ 观察一维 0-1 背包退化！
const wgt = [${Array.isArray(input.wgt) ? input.wgt.join(', ') : '1, 2, 3'}];
const val = [${Array.isArray(input.val) ? input.val.join(', ') : '5, 11, 15'}];
const cap = ${Number(input.cap ?? 5)};
const dp = al.trackArray(new Array(cap + 1).fill(0), '一维 0-1 背包 DP 数组');
for (let i = 1; i <= wgt.length; i++) {
  for (let c = cap; c >= 1; c--) {
    al.watch({ i, c, w: wgt[i - 1], v: val[i - 1] });
    if (wgt[i - 1] <= c) {
      dp[c] = Math.max(dp[c], dp[c - wgt[i - 1]] + val[i - 1]);
    }
  }
}`;
    }
    return `// 浏览器 JS 零插桩自动追踪沙盒（trackArray 自动记录数组读取/写入与代码行号）
const nums = al.trackArray([${nums}], 'JS 自动追踪数组');
for (let i = 0; i < nums.length - 1; i++) {
  for (let j = 0; j < nums.length - 1 - i; j++) {
    al.watch({ i, j });
    if (nums[j] > nums[j + 1]) {
      const tmp = nums[j];
      nums[j] = nums[j + 1];
      nums[j + 1] = tmp;
    }
  }
}`;
  }

  if (lang === 'python') {
    if (lessonId === '10-1-binary-search') {
      return `# Python sys.settrace 自动追踪（无需手写 al.step）
nums = [${Array.isArray(input.nums) ? [...(input.nums as number[])].sort((a, b) => a - b).join(', ') : '1, 3, 6, 12, 15'}]
target = ${Number(input.target ?? 6)}
i, j = 0, len(nums) - 1
while i <= j:
    m = (i + j) // 2
    if nums[m] < target: i = m + 1
    elif nums[m] > target: j = m - 1
    else: break`;
    }
    return `# Python sys.settrace 自动追踪（无需手写 al.step）
nums = [${nums}]
for i in range(len(nums) - 1):
    for j in range(len(nums) - 1 - i):
        if nums[j] > nums[j + 1]:
            nums[j], nums[j + 1] = nums[j + 1], nums[j]`;
  }

  // cpp
  return `// 本地 C++20 编译运行（需服务端开启 ALGOLENS_ENABLE_LOCAL_NATIVE_SANDBOX=1）
int main() {
    vector<int> nums = {${nums}};
    AL_STEP(3, nums, AL_PTRS({"i", 0}), "初始数组状态");
    for (int i = 0; i < (int)nums.size() - 1; i++) {
        for (int j = 0; j < (int)nums.size() - 1 - i; j++) {
            AL_WATCH("i", i);
            AL_WATCH("j", j);
            if (nums[j] > nums[j + 1]) {
                swap(nums[j], nums[j + 1]);
                AL_SWAP_STEP(10, nums, AL_PTRS({"j", j}, {"j+1", j+1}), "交换逆序相邻元素");
            }
        }
    }
    return 0;
}`;
}

export const CodeSyncPanel: React.FC<CodeSyncPanelProps> = ({ lessonId, currentInput }) => {
  const { profile, setLanguage, sessionToken, nativeSandboxEnabled } = useAppStore();
  const {
    steps,
    currentIndex,
    codeTemplates,
    lineAnnotations,
    bugLines,
    showLineAnnotations,
    toggleLineAnnotations,
    loadTrace,
    executionError,
  } = usePlayerStore();

  const lang = profile.preferredLang;
  const [sandboxMode, setSandboxMode] = useState(false);
  const [editableCode, setEditableCode] = useState(codeTemplates[lang] ?? '');
  const [sandboxRunning, setSandboxRunning] = useState(false);
  const [sandboxNotice, setSandboxNotice] = useState<string | null>(null);

  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const decorationsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!sandboxMode) {
      setEditableCode(codeTemplates[lang] ?? '');
    } else {
      const targetLang = lang === 'java' ? 'javascript' : (lang as 'cpp' | 'python' | 'javascript');
      setEditableCode(getLessonSandboxStarter(lessonId, targetLang, currentInput));
    }
  }, [codeTemplates, lang, sandboxMode, lessonId]);

  const currentStep = steps[currentIndex];
  const activeLine = currentStep?.lineMap?.[lang] ?? 1;
  const prevLine = currentStep?.prevLineMap?.[lang];
  const currentBugLines = bugLines[lang] ?? [];
  const currentAnnotation = lineAnnotations[lang]?.[activeLine];

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || sandboxMode) return;
    const decos: monaco.editor.IModelDeltaDecoration[] = [];

    for (const bLine of currentBugLines) {
      decos.push({
        range: new monaco.Range(bLine, 1, bLine, 1),
        options: { isWholeLine: true, className: 'monaco-bug-line-deco' },
      });
    }
    if (prevLine && prevLine !== activeLine) {
      decos.push({
        range: new monaco.Range(prevLine, 1, prevLine, 1),
        options: { isWholeLine: true, className: 'monaco-prev-line-deco' },
      });
    }
    if (activeLine >= 1) {
      decos.push({
        range: new monaco.Range(activeLine, 1, activeLine, 1),
        options: {
          isWholeLine: true,
          className: 'monaco-active-line-deco',
          glyphMarginClassName: 'monaco-active-glyph',
        },
      });
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    }
    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, decos);
  }, [activeLine, prevLine, sandboxMode, lang, currentBugLines]);

  const handleEnterSandbox = () => {
    setSandboxMode(true);
    setSandboxNotice(null);
    const targetLang: 'cpp' | 'python' | 'javascript' =
      lang === 'python' && nativeSandboxEnabled
        ? 'python'
        : lang === 'cpp' && nativeSandboxEnabled
        ? 'cpp'
        : 'javascript';
    if (targetLang !== lang) setLanguage(targetLang);
    setEditableCode(getLessonSandboxStarter(lessonId, targetLang, currentInput));
  };

  const handleRunSandbox = async () => {
    setSandboxRunning(true);
    setSandboxNotice(null);
    try {
      if (lang === 'javascript') {
        const res = await runJsInWorkerSandbox(editableCode, currentInput);
        loadTrace({
          lessonId,
          steps: res.steps,
          codeTemplates: { ...codeTemplates, javascript: editableCode },
          lineAnnotations,
          error: res.error,
          terminatedByWatchdog: res.terminatedByWatchdog,
        });
        setSandboxNotice(res.error ?? `浏览器 JS 自动追踪沙盒运行成功，共录制 ${res.steps.length} 步！`);
      } else {
        const targetLang = lang === 'python' ? 'python' : 'cpp';
        const resp = await fetch('/api/sandbox/run', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-algolens-token': sessionToken,
          },
          body: JSON.stringify({ language: targetLang, code: editableCode }),
        });
        const data = await resp.json();
        loadTrace({
          lessonId,
          steps: data.steps ?? [],
          codeTemplates: { ...codeTemplates, [targetLang]: editableCode },
          lineAnnotations,
          error: data.error,
          terminatedByWatchdog: data.terminatedByWatchdog,
        });
        setSandboxNotice(
          data.error ?? `${targetLang === 'cpp' ? 'C++20' : 'Python'} 本地运行成功，共录制 ${(data.steps ?? []).length} 步！`
        );
      }
    } catch (err) {
      setSandboxNotice(`沙盒调用失败：${(err as Error).message}`);
    } finally {
      setSandboxRunning(false);
    }
  };

  const monacoLang = lang === 'cpp' ? 'cpp' : lang === 'python' ? 'python' : lang === 'java' ? 'java' : 'javascript';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['cpp', 'python', 'java', 'javascript'] as LanguageId[]).map((l) => (
            <button
              key={l}
              type="button"
              className={`btn btn-sm ${lang === l ? 'btn-primary' : ''}`}
              onClick={() => setLanguage(l)}
            >
              {l === 'cpp' ? 'C++' : l === 'javascript' ? 'JS' : l === 'python' ? 'Python' : 'Java'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className={`btn btn-sm ${showLineAnnotations ? 'btn-primary' : ''}`}
            onClick={toggleLineAnnotations}
            title="显示/隐藏逐行白话注解"
          >
            <MessageSquareText size={13} />
            注解
          </button>
          {!sandboxMode ? (
            <button type="button" className="btn btn-sm" onClick={handleEnterSandbox} title="开启代码编辑沙盒">
              <Code2 size={13} />
              改代码实验
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={handleRunSandbox}
                disabled={sandboxRunning}
              >
                <Play size={13} />
                {sandboxRunning ? '运行中...' : '沙盒运行'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setSandboxMode(false);
                  setSandboxNotice(null);
                }}
              >
                <RotateCcw size={13} />
                退出沙盒
              </button>
            </>
          )}
        </div>
      </div>

      {showLineAnnotations && currentAnnotation && !sandboxMode && (
        <div
          style={{
            padding: '6px 10px',
            borderRadius: 8,
            background: currentBugLines.includes(activeLine) ? 'var(--sem-conflict-bg)' : 'var(--sem-compare-bg)',
            border: `1px solid ${currentBugLines.includes(activeLine) ? 'var(--sem-conflict-border)' : 'var(--sem-compare-border)'}`,
            color: currentBugLines.includes(activeLine) ? 'var(--sem-conflict-text)' : 'var(--sem-compare-text)',
            fontSize: 12,
          }}
        >
          <strong>L{activeLine} 白话注解：</strong>
          {currentAnnotation}
        </div>
      )}

      {(sandboxNotice || executionError) && (
        <div
          style={{
            padding: '7px 10px',
            borderRadius: 8,
            fontSize: 12,
            background: executionError ? 'var(--sem-conflict-bg)' : 'var(--sem-done-bg)',
            border: `1px solid ${executionError ? 'var(--sem-conflict-border)' : 'var(--sem-done-border)'}`,
            color: executionError ? 'var(--sem-conflict-text)' : 'var(--sem-done-text)',
            whiteSpace: 'pre-wrap',
          }}
        >
          {executionError || sandboxNotice}
        </div>
      )}

      <div style={{ flex: 1, minHeight: 240, border: '1px solid var(--border-color)', borderRadius: 10, overflow: 'hidden' }}>
        <Editor
          height="100%"
          language={monacoLang}
          value={editableCode}
          theme={profile.themeMode === 'dark' ? 'vs-dark' : 'vs'}
          onChange={(v) => sandboxMode && setEditableCode(v ?? '')}
          onMount={(editor) => {
            editorRef.current = editor;
          }}
          options={{
            readOnly: !sandboxMode,
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
            lineNumbers: 'on',
            glyphMargin: true,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 8, bottom: 8 },
          }}
        />
      </div>
    </div>
  );
};
