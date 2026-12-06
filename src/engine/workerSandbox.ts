import { StepSnapshot } from '../types/trace';

export interface WorkerSandboxResult {
  steps: StepSnapshot[];
  error?: string;
  terminatedByWatchdog?: boolean;
}

/**
 * 从 `new Error().stack` 提取最内层用户代码的真实行号（适配 Chrome/V8 `new Function` 两行包装偏移）
 */
export function extractUserLineFromStack(errStack?: string): number {
  if (!errStack) return 1;
  const matches = String(errStack).match(/<anonymous>:(\d+):\d+|Function:(\d+):\d+/g);
  if (matches && matches.length) {
    const first = matches[0];
    const num = parseInt((first.match(/:(\d+):/) || [])[1] || '1', 10);
    return Math.max(1, num - 2);
  }
  return 1;
}

/**
 * 浏览器端零权限 Web Worker JS 沙盒：
 * - 提供 `al.trackArray(arr, title)` 基于 ES6 Proxy 自动捕获数组读取与写入（赋值/交换），无需手写 `al.step`
 * - 提供 `al.traceFn(name, fn)` / `al.watch(vars)` 自动维护调用栈与变量监视
 * - 实时流式推送末尾 50 步缓存，即使触发 `while(true){}` 超时强杀仍能回放超时前最后现场
 */
export function runJsInWorkerSandbox(
  userCode: string,
  inputData: Record<string, unknown>,
  timeoutMs = 2000
): Promise<WorkerSandboxResult> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve({
      steps: [],
      error: '当前运行环境不支持 Web Worker。',
    });
  }

  return new Promise((resolve) => {
    const workerScript = `
      self.onmessage = function(e) {
        const { code, input } = e.data;
        const steps = [];
        const MAX_STEPS = 3000;
        let lastVars = {};
        let currentVarsObj = {};
        const callStack = [];
        let comparisons = 0;
        let arrayReads = 0;
        let swapsOrWrites = 0;
        let trackedTitle = 'JS 自动追踪数组';
        let activeRawArray = null;

        function extractLineFromStack(errStack) {
          if (!errStack) return 1;
          const matches = String(errStack).match(/<anonymous>:(\\d+):\\d+|Function:(\\d+):\\d+/g);
          if (matches && matches.length) {
            const first = matches[0];
            const num = parseInt((first.match(/:(\\d+):/) || [])[1] || '1', 10);
            return Math.max(1, num - 2);
          }
          return 1;
        }

        function pushSnapshot(line, explanation, arrRef, ptrsObj, tag, highlightIndices, highlightState) {
          if (steps.length >= MAX_STEPS) {
            self.postMessage({ type: 'progress', lastSteps: steps.slice(-50) });
            throw new Error('__WATCHDOG_MAX_STEPS__');
          }
          const watchVars = Object.entries(currentVarsObj).map(([name, val]) => {
            const s = String(val);
            const prev = lastVars[name];
            return { name, value: s, prevValue: prev, changed: prev !== undefined && prev !== s };
          });
          lastVars = {};
          for (const w of watchVars) lastVars[w.name] = w.value;

          const arrToRender = Array.isArray(arrRef) ? arrRef : activeRawArray;
          const hlSet = new Set(highlightIndices || []);
          const items = Array.isArray(arrToRender)
            ? arrToRender.map((v, idx) => ({
                id: 'item_' + idx,
                value: v,
                state: hlSet.has(idx) ? (highlightState || 'compare') : 'default'
              }))
            : [];
          const ptrs = Object.entries(ptrsObj || {}).map(([name, index]) => ({
            name,
            index: Number(index),
            color: 'pivot'
          }));

          steps.push({
            stepId: steps.length,
            semanticTag: tag || 'step',
            isMajorStep: tag !== 'step',
            lineMap: { cpp: line, python: line, java: line, javascript: line },
            variables: watchVars,
            callStack: callStack.map((f, idx) => ({
              id: f.id,
              fnName: f.fnName,
              args: f.args,
              locals: [],
              status: idx === callStack.length - 1 ? 'running' : 'waiting'
            })),
            scenes: items.length ? [{
              id: 'sandbox-array',
              title: trackedTitle,
              kind: 'array',
              displayMode: 'dual',
              items,
              pointers: ptrs
            }] : [],
            metrics: {
              comparisons,
              reads: arrayReads,
              swapsOrWrites,
              auxSpaceUnits: Math.max(1, callStack.length)
            },
            explanation: explanation || ('执行第 ' + line + ' 行')
          });

          if (steps.length % 20 === 0) {
            self.postMessage({ type: 'progress', lastSteps: steps.slice(-50) });
          }
        }

        const al = {
          watch(obj) {
            if (obj && typeof obj === 'object') {
              currentVarsObj = { ...currentVarsObj, ...obj };
            }
          },
          trackArray(rawArr, title) {
            const arr = [...rawArr];
            activeRawArray = arr;
            if (title) trackedTitle = title;
            let lastReadIdx = -1;
            let pendingReads = [];
            pushSnapshot(1, '初始化自动追踪数组 [' + arr.join(', ') + ']', arr, {}, 'init', [], 'default');

            return new Proxy(arr, {
              get(target, prop, receiver) {
                const idx = typeof prop === 'string' && /^\\d+$/.test(prop) ? Number(prop) : -1;
                if (idx >= 0) {
                  arrayReads += 1;
                  if (lastReadIdx !== idx) {
                    pendingReads = [lastReadIdx, idx].filter((x) => x >= 0).slice(-2);
                    lastReadIdx = idx;
                  }
                  const line = extractLineFromStack(new Error().stack);
                  pushSnapshot(
                    line,
                    '读取下标 [' + idx + '] = ' + target[idx],
                    target,
                    { read: idx },
                    'compare',
                    pendingReads,
                    'compare'
                  );
                }
                return Reflect.get(target, prop, receiver);
              },
              set(target, prop, value, receiver) {
                const ok = Reflect.set(target, prop, value, receiver);
                const idx = typeof prop === 'string' && /^\\d+$/.test(prop) ? Number(prop) : -1;
                if (idx >= 0) {
                  swapsOrWrites += 1;
                  const line = extractLineFromStack(new Error().stack);
                  pushSnapshot(
                    line,
                    '写入下标 [' + idx + '] = ' + value,
                    target,
                    { write: idx },
                    'swap',
                    [idx],
                    'swap'
                  );
                }
                return ok;
              }
            });
          },
          traceFn(fnName, fn) {
            return function(...args) {
              const id = 'wf_' + callStack.length + '_' + steps.length;
              callStack.push({ id, fnName, args: args.map((a) => Array.isArray(a) ? '[...]' : String(a)).join(', ') });
              try {
                return fn.apply(this, args);
              } finally {
                callStack.pop();
              }
            };
          },
          step(line, explanation, arr, pointers, vars, tag) {
            if (vars) currentVarsObj = { ...currentVarsObj, ...vars };
            if (tag === 'compare') comparisons += 1;
            if (tag === 'swap' || tag === 'write') swapsOrWrites += 1;
            pushSnapshot(line, explanation, arr, pointers, tag, [], tag === 'swap' ? 'swap' : 'default');
          }
        };

        try {
          const fn = new Function('input', 'al', code);
          fn(input, al);
          self.postMessage({ type: 'done', steps });
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          const isWatchdog = msg.includes('__WATCHDOG_MAX_STEPS__');
          self.postMessage({
            type: 'done',
            steps: steps.slice(-50),
            terminatedByWatchdog: isWatchdog,
            error: isWatchdog
              ? '检测到步数超过 3,000 步上限（疑似死循环），已保留末尾 50 步现场以供定位。'
              : 'JS 运行时异常：' + msg
          });
        }
      };
    `;

    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    let settled = false;
    let bufferedTailSteps: StepSnapshot[] = [];

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        steps: bufferedTailSteps,
        terminatedByWatchdog: true,
        error: `前端 JS 沙盒执行超时（> 2000ms）被强杀，已回放超时前最后 ${bufferedTailSteps.length} 步现场！`,
      });
    }, timeoutMs);

    worker.onmessage = (ev) => {
      const msg = ev.data;
      if (msg?.type === 'progress') {
        if (Array.isArray(msg.lastSteps)) bufferedTailSteps = msg.lastSteps;
        return;
      }
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        steps: msg.steps ?? [],
        error: msg.error,
        terminatedByWatchdog: msg.terminatedByWatchdog,
      });
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        steps: bufferedTailSteps,
        error: `Worker 执行失败：${err.message}`,
      });
    };

    worker.postMessage({ code: userCode, input: inputData });
  });
}
