import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { LanguageId, TraceExecutionResult, TreeNodeData } from '../../types/trace';

export type LessonTracerRunner = (
  lessonId: string,
  input: Record<string, unknown>,
  controls: Record<string, unknown>,
  faults: Record<string, boolean>
) => TraceExecutionResult;

function make021Templates(mode: string, missingBase: boolean): Record<LanguageId, string> {
  if (mode === 'iteration') {
    return {
      cpp: `int forLoopSum(int n) { // @step:init
    int res = 0;
    for (int i = 1; i <= n; i++) { // @step:loop @note:仅单层循环，调用栈深度恒为 O(1)
        res += i; // @step:acc
    }
    return res; // @step:done
}`,
      python: `def for_loop_sum(n: int) -> int: # @step:init
    res = 0
    for i in range(1, n + 1): # @step:loop @note:迭代仅使用 O(1) 栈空间
        res += i # @step:acc
    return res # @step:done`,
      java: `int forLoopSum(int n) { // @step:init
    int res = 0;
    for (int i = 1; i <= n; i++) { // @step:loop @note:迭代无新栈帧压入
        res += i; // @step:acc
    }
    return res; // @step:done
}`,
      javascript: `function forLoopSum(n) { // @step:init
    let res = 0;
    for (let i = 1; i <= n; i++) { // @step:loop @note:迭代仅使用 O(1) 栈空间
        res += i; // @step:acc
    }
    return res; // @step:done
}`,
    };
  }
  if (mode === 'fibonacci') {
    return {
      cpp: `int fib(int n) { // @step:call @note:每次递归会开辟新栈帧
    if (n == 1 || n == 2) // @step:base
        return n - 1;
    int res = fib(n - 1) + fib(n - 2); // @step:ret @note:树形双分支递归产生大量重复计算
    return res;
}`,
      python: `def fib(n: int) -> int: # @step:call @note:每次递归开辟独立栈帧
    if n == 1 or n == 2: # @step:base
        return n - 1
    res = fib(n - 1) + fib(n - 2) # @step:ret @note:双分支产生重复子问题
    return res`,
      java: `int fib(int n) { // @step:call @note:每次递归压入栈帧
    if (n == 1 || n == 2) // @step:base
        return n - 1;
    int res = fib(n - 1) + fib(n - 2); // @step:ret
    return res;
}`,
      javascript: `function fib(n) { // @step:call @note:每次递归压入栈帧
    if (n === 1 || n === 2) // @step:base
        return n - 1;
    const res = fib(n - 1) + fib(n - 2); // @step:ret
    return res;
}`,
    };
  }
  if (missingBase) {
    return {
      cpp: `int recur(int n) { // @step:call
    // 缺少终止条件 if (n == 1) return 1; // @bug @step:overflow @note:漏写递归终止条件，将无限建帧导致栈溢出！
    int res = recur(n - 1); // @step:recurse
    return n + res; // @step:ret
}`,
      python: `def recur(n: int) -> int: # @step:call
    # 缺少终止条件 if n == 1: return 1 # @bug @step:overflow @note:缺少终止条件导致无限递归！
    res = recur(n - 1) # @step:recurse
    return n + res # @step:ret`,
      java: `int recur(int n) { // @step:call
    // 缺少终止条件 if (n == 1) return 1; // @bug @step:overflow @note:缺少终止条件导致 StackOverflowError！
    int res = recur(n - 1); // @step:recurse
    return n + res; // @step:ret
}`,
      javascript: `function recur(n) { // @step:call
    // 缺少终止条件 if (n === 1) return 1; // @bug @step:overflow @note:缺少终止条件导致 Maximum call stack exceeded！
    const res = recur(n - 1); // @step:recurse
    return n + res; // @step:ret
}`,
    };
  }
  return {
    cpp: `int recur(int n) { // @step:call @note:“递”：每层调用开辟独立栈帧
    if (n == 1)
        return 1; // @step:base @note:触发终止条件，停止向下建帧
    int res = recur(n - 1); // @step:recurse
    return n + res; // @step:ret @note:“归”：累加返回值并销毁本层栈帧
}`,
    python: `def recur(n: int) -> int: # @step:call @note:“递”：压入独立栈帧
    if n == 1:
        return 1 # @step:base @note:触发终止条件开始回归
    res = recur(n - 1) # @step:recurse
    return n + res # @step:ret @note:“归”：返回累加结果并出栈`,
    java: `int recur(int n) { // @step:call
    if (n == 1)
        return 1; // @step:base
    int res = recur(n - 1); // @step:recurse
    return n + res; // @step:ret
}`,
    javascript: `function recur(n) { // @step:call
    if (n === 1)
        return 1; // @step:base
    const res = recur(n - 1); // @step:recurse
    return n + res; // @step:ret
}`,
  };
}

function make022Templates(pattern: string): Record<LanguageId, string> {
  if (pattern === 'doubling') {
    return {
      cpp: `int logarithmic(int n) {
    int count = 0, i = 1;
    while (i < n) { // @step:body @note:每次倍增 i *= 2，仅执行 log2(n) 步
        count++;
        i *= 2;
    }
    return count;
}`,
      python: `def logarithmic(n: int) -> int:
    count, i = 0, 1
    while i < n: # @step:body @note:指数倍增步长，复杂度 O(log n)
        count += 1
        i *= 2
    return count`,
      java: `int logarithmic(int n) {
    int count = 0, i = 1;
    while (i < n) { // @step:body @note:对数阶 O(log n)
        count++;
        i *= 2;
    }
    return count;
}`,
      javascript: `function logarithmic(n) {
    let count = 0, i = 1;
    while (i < n) { // @step:body @note:对数阶 O(log n)
        count++;
        i *= 2;
    }
    return count;
}`,
    };
  }
  if (pattern === 'linear') {
    return {
      cpp: `int linear(int n) {
    int count = 0;
    for (int i = 0; i < n; i++) { // @step:body @note:单层循环执行 n 次，线性阶 O(n)
        count++;
    }
    return count;
}`,
      python: `def linear(n: int) -> int:
    count = 0
    for i in range(n): # @step:body @note:线性阶 O(n)
        count += 1
    return count`,
      java: `int linear(int n) {
    int count = 0;
    for (int i = 0; i < n; i++) { // @step:body @note:线性阶 O(n)
        count++;
    }
    return count;
}`,
      javascript: `function linear(n) {
    let count = 0;
    for (let i = 0; i < n; i++) { // @step:body @note:线性阶 O(n)
        count++;
    }
    return count;
}`,
    };
  }
  return {
    cpp: `int quadratic(int n) {
    int count = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            count++; // @step:body @note:双层嵌套循环总操作数 n * n -> 平方阶 O(n²)
        }
    }
    return count;
}`,
    python: `def quadratic(n: int) -> int:
    count = 0
    for i in range(n):
        for j in range(n):
            count += 1 # @step:body @note:平方阶 O(n²)
    return count`,
    java: `int quadratic(int n) {
    int count = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            count++; // @step:body @note:平方阶 O(n²)
        }
    }
    return count;
}`,
    javascript: `function quadratic(n) {
    let count = 0;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            count++; // @step:body @note:平方阶 O(n²)
        }
    }
    return count;
}`,
  };
}

const RAW_03_1: Record<LanguageId, string> = {
  cpp: `int8_t toTwosComplement(int num) {
    uint8_t mag = abs(num); // @step:sign_mag @note:提取符号位与绝对值生成原码
    if (num >= 0) return mag;
    uint8_t ones = ~mag;     // @step:ones @note:负数数值位逐位取反得反码
    uint8_t twos = ones + 1; // @step:twos @note:反码加 1 得补码，统一加减法电路
    return (int8_t)twos;
}`,
  python: `def to_twos_complement(num: int) -> str:
    mag = abs(num) # @step:sign_mag @note:提取绝对值原码
    if num >= 0: return format(num, '08b')
    ones = (~mag) & 0xFF # @step:ones @note:按位取反得反码
    twos = (ones + 1) & 0xFF # @step:twos @note:反码 + 1 得补码
    return format(twos, '08b')`,
  java: `byte toTwosComplement(int num) {
    int mag = Math.abs(num); // @step:sign_mag
    if (num >= 0) return (byte) mag;
    int ones = (~mag) & 0xFF; // @step:ones
    int twos = (ones + 1) & 0xFF; // @step:twos
    return (byte) twos;
}`,
  javascript: `function toTwosComplement(num) {
    const mag = Math.abs(num); // @step:sign_mag
    if (num >= 0) return num & 0xff;
    const ones = (~mag) & 0xff; // @step:ones
    const twos = (ones + 1) & 0xff; // @step:twos
    return twos;
}`,
};

const RAW_03_2: Record<LanguageId, string> = {
  cpp: `vector<uint8_t> encodeUTF8(uint32_t cp) {
    if (cp <= 0x7F) return { (uint8_t)cp }; // @step:b1 @note:ASCII 范围单字节编码
    if (cp <= 0x7FF) return { 0xC0 | (cp >> 6), 0x80 | (cp & 0x3F) }; // @step:b2 @note:2 字节模板
    if (cp <= 0xFFFF) return { 0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F) }; // @step:b3 @note:常用中文占 3 字节
    return { 0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F) }; // @step:b4 @note:Emoji 占 4 字节
}`,
  python: `def encode_utf8(ch: str) -> bytes:
    cp = ord(ch)
    if cp <= 0x7F: return ch.encode('utf-8') # @step:b1 @note:1 字节 ASCII
    if cp <= 0x7FF: return ch.encode('utf-8') # @step:b2 @note:2 字节 UTF-8
    if cp <= 0xFFFF: return ch.encode('utf-8') # @step:b3 @note:3 字节中文
    return ch.encode('utf-8') # @step:b4 @note:4 字节 Emoji`,
  java: `byte[] encodeUTF8(int cp) {
    if (cp <= 0x7F) return new String(Character.toChars(cp)).getBytes(); // @step:b1
    if (cp <= 0x7FF) return new String(Character.toChars(cp)).getBytes(); // @step:b2
    if (cp <= 0xFFFF) return new String(Character.toChars(cp)).getBytes(); // @step:b3
    return new String(Character.toChars(cp)).getBytes(); // @step:b4
}`,
  javascript: `function encodeUTF8(ch) {
    const bytes = Array.from(new TextEncoder().encode(ch));
    if (bytes.length === 1) return bytes; // @step:b1
    if (bytes.length === 2) return bytes; // @step:b2
    if (bytes.length === 3) return bytes; // @step:b3
    return bytes; // @step:b4
}`,
};

export const runStage1Lesson: LessonTracerRunner = (lessonId, input, controls, faults) => {
  const tracer = new CodeTracer(3000);

  if (lessonId === '02-1-iteration-vs-recursion') {
    const mode = String(controls.mode ?? 'recursion');
    const n = Math.max(1, Math.min(8, Number(input.n ?? 4)));
    const missingBase = Boolean(faults.missingBaseCase);
    const parsed = parseAnchoredTemplates(make021Templates(mode, missingBase));
    tracer.setAnchorMap(parsed.anchorMap);

    if (mode === 'iteration') {
      let res = 0;
      tracer.pushFrame('forLoopSum', `n=${n}`, { n, res: 0, i: 1 });
      tracer.emit({
        semanticTag: 'init',
        isMajorStep: true,
        anchor: 'init',
        variables: { mode: '迭代循环', n, i: 1, res: 0 },
        scenes: [
          {
            id: 'iter-bar',
            title: '迭代循环变量条（仅 O(1) 栈空间）',
            kind: 'array',
            displayMode: 'boxes',
            items: Array.from({ length: n }, (_, k) => ({
              id: `it_${k + 1}`,
              value: k + 1,
              state: 'default',
            })),
            pointers: [{ name: 'i', index: 0, color: 'pivot' }],
          },
        ],
        explanation: `启动迭代求和：仅使用 1 个函数栈帧与固定变量 res、i，计算 1 到 ${n} 的和。`,
      });
      for (let i = 1; i <= n; i++) {
        res += i;
        tracer.updateTopFrame({ n, i, res });
        tracer.emit({
          semanticTag: 'write',
          isMajorStep: true,
          comparisonsDelta: 1,
          swapsDelta: 1,
          anchor: 'acc',
          variables: { n, i, res },
          scenes: [
            {
              id: 'iter-bar',
              title: '迭代循环变量条（O(1) 空间）',
              kind: 'array',
              displayMode: 'boxes',
              items: Array.from({ length: n }, (_, k) => ({
                id: `it_${k + 1}`,
                value: k + 1,
                state: k + 1 < i ? 'done' : k + 1 === i ? 'swap' : 'default',
              })),
              pointers: [{ name: 'i', index: i - 1, color: 'pivot' }],
            },
          ],
          explanation: `第 ${i} 轮迭代：将 ${i} 累加到 res，当前 res = ${res}。注意：没有新增栈帧！`,
        });
      }
      tracer.popFrame(String(res));
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        anchor: 'done',
        variables: { n, res },
        scenes: [
          {
            id: 'iter-bar',
            title: '迭代完成',
            kind: 'array',
            displayMode: 'boxes',
            items: Array.from({ length: n }, (_, k) => ({ id: `it_${k + 1}`, value: k + 1, state: 'done' })),
          },
        ],
        explanation: `迭代结束，返回总和 res = ${res}。时间复杂度 O(n)，空间复杂度 O(1)。`,
      });
    } else if (mode === 'fibonacci') {
      const fibN = Math.min(5, Math.max(2, n));
      const nodes: TreeNodeData[] = [];
      let idSeq = 0;
      const runFib = (k: number, parentId: string | null, isLeft: boolean): number => {
        const nid = `fib_${++idSeq}`;
        nodes.push({ id: nid, label: `f(${k})`, leftId: null, rightId: null, state: 'compare', subText: '计算中' });
        if (parentId) {
          const p = nodes.find((x) => x.id === parentId)!;
          if (isLeft) p.leftId = nid;
          else p.rightId = nid;
        }
        tracer.pushFrame('fib', `n=${k}`, { n: k }, { highlightIds: [nid] });
        tracer.emit({
          semanticTag: 'push',
          isMajorStep: true,
          comparisonsDelta: 1,
          auxSpaceUnits: tracer.getStackDepth(),
          anchor: 'call',
          variables: { n: k, stackDepth: tracer.getStackDepth() },
          scenes: [
            {
              id: 'fib-tree',
              title: '斐波那契递归调用树（观察重复子问题与栈深度）',
              kind: 'tree',
              rootId: nodes[0].id,
              nodes: structuredClone(nodes),
              isCallTree: true,
            },
          ],
          explanation: `“递”向调用 fib(${k})：新栈帧压入调用栈，当前栈深度 = ${tracer.getStackDepth()}。`,
        });

        let val: number;
        if (k <= 2) {
          val = k - 1;
        } else {
          const l = runFib(k - 1, nid, true);
          const r = runFib(k - 2, nid, false);
          val = l + r;
        }
        const curNode = nodes.find((x) => x.id === nid)!;
        curNode.state = 'done';
        curNode.subText = `=${val}`;
        tracer.popFrame(String(val));
        tracer.emit({
          semanticTag: 'pop',
          isMajorStep: true,
          swapsDelta: 1,
          auxSpaceUnits: Math.max(1, tracer.getStackDepth()),
          anchor: k <= 2 ? 'base' : 'ret',
          variables: { n: k, returnVal: val, stackDepth: tracer.getStackDepth() },
          scenes: [
            {
              id: 'fib-tree',
              title: '斐波那契递归调用树',
              kind: 'tree',
              rootId: nodes[0].id,
              nodes: structuredClone(nodes),
              isCallTree: true,
            },
          ],
          explanation: `“归”自 fib(${k}) 返回结果 ${val}，销毁本层栈帧。`,
        });
        return val;
      };
      runFib(fibN, null, true);
    } else {
      const nodes: TreeNodeData[] = [];
      let idSeq = 0;
      const recur = (k: number, parentId: string | null): number => {
        if (missingBase && tracer.getStackDepth() >= 10) {
          tracer.emit({
            semanticTag: 'warning',
            isMajorStep: true,
            anchor: 'overflow',
            variables: { n: k, stackDepth: tracer.getStackDepth() },
            scenes: [
              {
                id: 'recur-tree',
                title: '递归调用树（栈溢出警报！）',
                kind: 'tree',
                rootId: nodes[0].id,
                nodes: nodes.map((nd) => ({ ...nd, state: 'conflict' })),
                isCallTree: true,
              },
            ],
            explanation: `堆栈溢出 (Stack Overflow)！由于未写终止条件 if (n == 1) return 1，n 一路减为 ${k} 仍持续建帧，触发保护拦截！`,
            warningBanner: 'Stack Overflow 警告：缺少终止条件导致无限递归！',
          });
          return 0;
        }

        const nid = `r_${++idSeq}`;
        nodes.push({ id: nid, label: `recur(${k})`, leftId: null, rightId: null, state: 'compare', subText: '递进中' });
        if (parentId) {
          const p = nodes.find((x) => x.id === parentId)!;
          p.leftId = nid;
        }
        tracer.pushFrame('recur', `n=${k}`, { n: k, res: '?' }, { highlightIds: [nid] });
        tracer.emit({
          semanticTag: 'push',
          isMajorStep: true,
          comparisonsDelta: 1,
          auxSpaceUnits: tracer.getStackDepth(),
          anchor: 'call',
          variables: { n: k, stackDepth: tracer.getStackDepth() },
          scenes: [
            {
              id: 'recur-tree',
              title: '递归调用树（递进建帧 ↓ 与归来销毁 ↑）',
              kind: 'tree',
              rootId: nodes[0].id,
              nodes: structuredClone(nodes),
              isCallTree: true,
            },
          ],
          explanation: `【递】调用 recur(${k})：开辟新栈帧保存局部变量 n=${k}（各层栈帧中的 n 互不共享内存）。`,
        });

        if (!missingBase && k === 1) {
          const nd = nodes.find((x) => x.id === nid)!;
          nd.state = 'done';
          nd.subText = '基准=1';
          tracer.popFrame('1');
          tracer.emit({
            semanticTag: 'found',
            isMajorStep: true,
            anchor: 'base',
            variables: { n: k, returnVal: 1 },
            scenes: [
              {
                id: 'recur-tree',
                title: '递归调用树（触发终止条件）',
                kind: 'tree',
                rootId: nodes[0].id,
                nodes: structuredClone(nodes),
                isCallTree: true,
              },
            ],
            explanation: `触发终止条件 n == 1！停止向下递进，开始逐层“归”回返回值 1。`,
          });
          return 1;
        }

        const res = recur(k - 1, nid);
        if (missingBase && tracer.getStackDepth() >= 10) return 0;
        const total = k + res;
        const nd = nodes.find((x) => x.id === nid)!;
        nd.state = 'done';
        nd.subText = `返回 ${total}`;
        tracer.updateTopFrame({ n: k, res }, { highlightIds: [nid] });
        tracer.popFrame(String(total));
        tracer.emit({
          semanticTag: 'pop',
          isMajorStep: true,
          swapsDelta: 1,
          auxSpaceUnits: Math.max(1, tracer.getStackDepth()),
          anchor: 'ret',
          variables: { n: k, res, returnVal: total },
          scenes: [
            {
              id: 'recur-tree',
              title: '递归调用树（向上回归）',
              kind: 'tree',
              rootId: nodes[0].id,
              nodes: structuredClone(nodes),
              isCallTree: true,
            },
          ],
          explanation: `【归】recur(${k}) 收到子调用返回 res=${res}，计算 ${k} + ${res} = ${total} 后销毁本帧。`,
        });
        return total;
      };
      recur(n, null);
    }

    return {
      lessonId,
      steps: tracer.getSteps(),
      codeTemplates: parsed.codeTemplates,
      lineAnnotations: parsed.lineAnnotations,
      bugLines: parsed.bugLines,
      anchorMap: parsed.anchorMap,
    };
  }

  if (lessonId === '02-2-complexity-analysis') {
    const n = Math.max(2, Math.min(8, Number(input.n ?? 5)));
    const pattern = String(controls.pattern ?? 'quadratic');
    const parsed = parseAnchoredTemplates(make022Templates(pattern));
    tracer.setAnchorMap(parsed.anchorMap);
    const counts: number[] = [];

    if (pattern === 'doubling') {
      let i = 1;
      let ops = 0;
      while (i < n * 4) {
        ops++;
        counts.push(ops);
        tracer.emit({
          semanticTag: 'compare',
          isMajorStep: true,
          comparisonsDelta: 1,
          anchor: 'body',
          variables: { n: n * 4, i, ops, complexity: 'O(log n)' },
          scenes: [
            {
              id: 'ops-bars',
              title: `倍增循环操作增长条（i = ${i}，每次 *= 2 -> O(log n)）`,
              kind: 'array',
              displayMode: 'bars',
              items: counts.map((c, idx) => ({ id: `op_${idx}`, value: c, state: idx === counts.length - 1 ? 'swap' : 'done' })),
            },
          ],
          explanation: `循环变量 i 按 2 倍增长（当前 i=${i}），总执行次数仅 ${ops} 次，属于对数阶 O(log n)。`,
        });
        i *= 2;
      }
    } else if (pattern === 'linear') {
      for (let i = 0; i < n; i++) {
        counts.push(i + 1);
        tracer.emit({
          semanticTag: 'step',
          isMajorStep: true,
          comparisonsDelta: 1,
          anchor: 'body',
          variables: { n, i, count: i + 1, complexity: 'O(n)' },
          scenes: [
            {
              id: 'ops-bars',
              title: '单层循环执行频次（线性阶 O(n)）',
              kind: 'array',
              displayMode: 'bars',
              items: counts.map((c, idx) => ({ id: `op_${idx}`, value: c, state: idx === counts.length - 1 ? 'compare' : 'done' })),
            },
          ],
          explanation: `单层循环第 ${i + 1}/${n} 次执行，操作数与输入规模 n 呈线性正比。`,
        });
      }
    } else {
      let count = 0;
      for (let i = 0; i < n; i++) {
        let rowOps = 0;
        for (let j = 0; j < n; j++) {
          count++;
          rowOps++;
        }
        counts.push(count);
        tracer.emit({
          semanticTag: 'write',
          isMajorStep: true,
          comparisonsDelta: n,
          swapsDelta: rowOps,
          anchor: 'body',
          variables: { n, i, innerOps: rowOps, totalCount: count, complexity: 'O(n²)' },
          scenes: [
            {
              id: 'ops-bars',
              title: `双层嵌套循环累计操作次数（平方阶 O(n²)，当前 n=${n}）`,
              kind: 'array',
              displayMode: 'bars',
              items: counts.map((c, idx) => ({ id: `row_${idx}`, value: c, state: idx === counts.length - 1 ? 'swap' : 'compare' })),
            },
          ],
          explanation: `外层 i=${i} 结束，内层执行了 ${n} 次，累计操作总数 = ${count}（接近 n²=${n * n}）。`,
        });
      }
    }

    return {
      lessonId,
      steps: tracer.getSteps(),
      codeTemplates: parsed.codeTemplates,
      lineAnnotations: parsed.lineAnnotations,
      bugLines: parsed.bugLines,
      anchorMap: parsed.anchorMap,
    };
  }

  if (lessonId === '03-1-number-encoding') {
    const parsed = parseAnchoredTemplates(RAW_03_1);
    tracer.setAnchorMap(parsed.anchorMap);
    const num = Math.max(-128, Math.min(127, Number(input.num ?? -5)));
    const absVal = Math.abs(num);
    const to7 = (v: number) => (v & 0x7f).toString(2).padStart(7, '0').split('');
    const signBit = num < 0 ? '1' : '0';
    const signMag = { label: '1. 原码 (Sign-Magnitude)', sign: signBit, body: to7(absVal) };
    const onesBody = num < 0 ? to7((~absVal) & 0x7f) : to7(absVal);
    const onesComp = { label: '2. 反码 (One’s Complement：负数值位逐位取反)', sign: signBit, body: onesBody };
    const twosVal = num & 0xff;
    const twosSign = ((twosVal >> 7) & 1).toString();
    const twosComp = { label: '3. 补码 (Two’s Complement：反码 + 1)', sign: twosSign, body: to7(twosVal) };

    tracer.emit({
      semanticTag: 'init',
      isMajorStep: true,
      anchor: 'sign_mag',
      variables: { num, signBit, absVal },
      scenes: [
        {
          id: 'bin-reg',
          title: '8 位有符号整数编码寄存器 — 原码',
          kind: 'special',
          variant: 'binary_encoding',
          payload: { decimal: num, bits: [signMag] },
        },
      ],
      explanation: `整数 ${num} 的符号位为 ${signBit}（${num < 0 ? '负数' : '非负数'}），绝对值 ${absVal} 的 7 位二进制即原码表示。`,
    });

    tracer.emit({
      semanticTag: 'write',
      isMajorStep: true,
      swapsDelta: 7,
      anchor: 'ones',
      variables: { num, stage: '反码转换' },
      scenes: [
        {
          id: 'bin-reg',
          title: '8 位有符号整数编码寄存器 — 原码 → 反码',
          kind: 'special',
          variant: 'binary_encoding',
          payload: { decimal: num, bits: [signMag, onesComp] },
        },
      ],
      explanation: num < 0
        ? `负数求反码：保持符号位 1 不变，数值位逐位取反（0↔1）。`
        : `非负数的原码、反码、补码完全一致！`,
    });

    tracer.emit({
      semanticTag: 'complete',
      isMajorStep: true,
      swapsDelta: 1,
      anchor: 'twos',
      variables: { num, twosHex: '0x' + twosVal.toString(16).toUpperCase().padStart(2, '0') },
      scenes: [
        {
          id: 'bin-reg',
          title: '8 位有符号整数编码寄存器 — 补码完成',
          kind: 'special',
          variant: 'binary_encoding',
          payload: { decimal: num, bits: [signMag, onesComp, twosComp] },
        },
      ],
      explanation: `补码 = 反码 + 1（例如 -1 补码 11111111 加 +1 补码 00000001 自然溢出归零为 00000000）。-128 在补码中编码为 10000000，消除了 +0/-0 冗余。`,
    });

    return {
      lessonId,
      steps: tracer.getSteps(),
      codeTemplates: parsed.codeTemplates,
      lineAnnotations: parsed.lineAnnotations,
      bugLines: parsed.bugLines,
      anchorMap: parsed.anchorMap,
    };
  }

  // 03-2-char-encoding
  const parsed = parseAnchoredTemplates(RAW_03_2);
  tracer.setAnchorMap(parsed.anchorMap);
  const text = String(input.text ?? 'Hi中🚀').slice(0, 8);
  const encoder = new TextEncoder();
  const decodedChars: { ch: string; codePoint: string; template: string; bytes: string[] }[] = [];
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0) ?? 0;
    const raw = Array.from(encoder.encode(ch));
    const anchor = raw.length === 1 ? 'b1' : raw.length === 2 ? 'b2' : raw.length === 3 ? 'b3' : 'b4';
    const template =
      raw.length === 1
        ? '0xxxxxxx (1字节 ASCII)'
        : raw.length === 2
        ? '110xxxxx 10xxxxxx (2字节)'
        : raw.length === 3
        ? '1110xxxx 10xxxxxx 10xxxxxx (3字节)'
        : '11110xxx 10xxxxxx 10xxxxxx 10xxxxxx (4字节)';
    decodedChars.push({
      ch,
      codePoint: 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'),
      template,
      bytes: raw.map((b) => '0x' + b.toString(16).toUpperCase() + ' (' + b.toString(2).padStart(8, '0') + ')'),
    });
    tracer.emit({
      semanticTag: 'write',
      isMajorStep: true,
      swapsDelta: raw.length,
      anchor,
      variables: { char: ch, codePoint: 'U+' + cp.toString(16).toUpperCase(), byteCount: raw.length },
      scenes: [
        {
          id: 'utf8-view',
          title: `UTF-8 变长字节拆解（共 "${text}"）`,
          kind: 'special',
          variant: 'utf8_encoding',
          payload: { chars: structuredClone(decodedChars) },
        },
      ],
      explanation: `字符 "${ch}" 的 Unicode 码点为 U+${cp.toString(16).toUpperCase()}，匹配 UTF-8 模板 ${template}，实际占用 ${raw.length} 字节。`,
    });
  }

  return {
    lessonId,
    steps: tracer.getSteps(),
    codeTemplates: parsed.codeTemplates,
    lineAnnotations: parsed.lineAnnotations,
    bugLines: parsed.bugLines,
    anchorMap: parsed.anchorMap,
  };
};
