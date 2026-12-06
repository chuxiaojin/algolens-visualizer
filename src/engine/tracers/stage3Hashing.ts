import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { LanguageId, SemanticState } from '../../types/trace';
import { LessonTracerRunner } from './stage1Foundations';

function make061Templates(strategy: string, disableTombstone: boolean): Record<LanguageId, string> {
  if (strategy === 'chaining') {
    return {
      cpp: `void put(int key, string val) { // @step:init
    if (loadFactor() > 0.75) extend(); // @step:rehash @note:负载因子 > 0.75 触发 2 倍扩容 Rehash
    int index = hashFunc(key);
    for (auto& pair : buckets[index]) {
        if (pair.key == key) { pair.val = val; return; }
    }
    buckets[index].push_back(Pair(key, val)); // @step:write @note:链式地址法：冲突元素挂载桶链表尾部
}`,
      python: `def put(self, key: int, val: str): # @step:init
    if self.load_factor() > 0.75: self.extend() # @step:rehash @note:触发 2 倍 Rehash
    index = self.hash_func(key)
    for pair in self.buckets[index]:
        if pair.key == key:
            pair.val = val; return
    self.buckets[index].append(Pair(key, val)) # @step:write @note:挂载到桶链表尾部`,
      java: `void put(int key, String val) { // @step:init
    if (loadFactor() > 0.75) extend(); // @step:rehash
    int index = hashFunc(key);
    for (Pair p : buckets[index]) {
        if (p.key == key) { p.val = val; return; }
    }
    buckets[index].add(new Pair(key, val)); // @step:write
}`,
      javascript: `function put(key, val) { // @step:init
    if (loadFactor() > 0.75) extend(); // @step:rehash
    const index = hashFunc(key);
    for (const p of buckets[index]) {
        if (p.key === key) { p.val = val; return; }
    }
    buckets[index].push({ key, val }); // @step:write
}`,
    };
  }

  const probeExpr = strategy === 'open_quadratic' ? '(base + step * step) % capacity' : '(index + 1) % capacity';
  const probePy = strategy === 'open_quadratic' ? '(base + step * step) % self.capacity' : '(index + 1) % self.capacity';
  const delLineCpp = disableTombstone
    ? 'buckets[index] = nullptr; // @bug @step:del @note:错误：直接置空会切断后续冲突元素的探测链！'
    : 'buckets[index] = TOMBSTONE; // @step:del @note:留下墓碑懒删除标记，保护后续冲突元素探测链';
  const delLinePy = disableTombstone
    ? 'self.buckets[index] = None # @bug @step:del @note:直接置 None 会导致后续查找断链！'
    : 'self.buckets[index] = self.TOMBSTONE # @step:del @note:留下墓碑标记保护探测链';
  const delLineJava = disableTombstone
    ? 'buckets[index] = null; // @bug @step:del'
    : 'buckets[index] = TOMBSTONE; // @step:del';

  return {
    cpp: `void put(int key, string val) { // @step:init
    if (loadFactor() > 0.75) extend(); // @step:rehash @note:负载因子 > 0.75 触发 2 倍扩容 Rehash
    int base = hashFunc(key), index = base, step = 0;
    while (buckets[index] != nullptr && buckets[index] != TOMBSTONE) {
        if (buckets[index]->key == key) { buckets[index]->val = val; return; }
        step++; index = ${probeExpr}; // @step:probe @note:发生冲突，按开放寻址步长向后探测
    }
    buckets[index] = new Pair(key, val); // @step:write
}
void removeAt(int index) {
    ${delLineCpp}
}`,
    python: `def put(self, key: int, val: str): # @step:init
    if self.load_factor() > 0.75: self.extend() # @step:rehash
    base = self.hash_func(key); index = base; step = 0
    while self.buckets[index] not in (None, self.TOMBSTONE):
        if self.buckets[index].key == key: self.buckets[index].val = val; return
        step += 1; index = ${probePy} # @step:probe
    self.buckets[index] = Pair(key, val) # @step:write
def remove_at(self, index: int):
    ${delLinePy}`,
    java: `void put(int key, String val) { // @step:init
    if (loadFactor() > 0.75) extend(); // @step:rehash
    int base = hashFunc(key), index = base, step = 0;
    while (buckets[index] != null && buckets[index] != TOMBSTONE) {
        if (buckets[index].key == key) { buckets[index].val = val; return; }
        step++; index = ${probeExpr}; // @step:probe
    }
    buckets[index] = new Pair(key, val); // @step:write
}
void removeAt(int index) {
    ${delLineJava}
}`,
    javascript: `function put(key, val) { // @step:init
    if (loadFactor() > 0.75) extend(); // @step:rehash
    let base = hashFunc(key), index = base, step = 0;
    while (buckets[index] !== null && buckets[index] !== TOMBSTONE) {
        if (buckets[index].key === key) { buckets[index].val = val; return; }
        step++; index = ${probeExpr}; // @step:probe
    }
    buckets[index] = { key, val }; // @step:write
}
function removeAt(index) {
    ${delLineJava}
}`,
  };
}

export const runStage3Lesson: LessonTracerRunner = (lessonId, input, controls, faults) => {
  const tracer = new CodeTracer(3000);
  const strategy = String(controls.strategy ?? 'open_linear');
  const keys = Array.isArray(input.keys) ? input.keys.map(Number) : [12836, 15937, 16750, 13276, 10583];
  const disableTombstone = Boolean(faults.disableTombstone);

  const parsed = parseAnchoredTemplates(make061Templates(strategy, disableTombstone));
  tracer.setAnchorMap(parsed.anchorMap);

  let capacity = 4;
  if (strategy === 'chaining') {
    let buckets: { key: number; val: string }[][] = Array.from({ length: capacity }, () => []);
    let size = 0;

    const emitChaining = (
      tag: 'init' | 'compare' | 'write' | 'rehash',
      anchor: string,
      msg: string,
      activeBucket = -1,
      beam?: { key: string; hashExpr: string; targetBucket: number }
    ) => {
      tracer.emit({
        semanticTag: tag,
        isMajorStep: true,
        anchor,
        variables: {
          strategy: '链式地址法',
          capacity,
          size,
          loadFactor: (size / capacity).toFixed(2),
        },
        scenes: [
          {
            id: 'hash-buckets',
            title: `哈希表（链式地址法 · 负载因子 ${(size / capacity).toFixed(2)}）`,
            kind: 'array',
            displayMode: 'buckets',
            items: [],
            hashBeam: beam,
            buckets: buckets.map((chain, bIdx) => ({
              index: bIdx,
              label: `桶[${bIdx}]`,
              entries: chain.map((p, idx) => ({
                id: `b_${bIdx}_${idx}_${p.key}`,
                key: String(p.key),
                value: p.val,
                state: bIdx === activeBucket ? 'done' : 'default',
              })),
            })),
          },
        ],
        explanation: msg,
      });
    };

    emitChaining('init', 'init', `初始化容量 capacity=${capacity} 的链式地址哈希表，负载因子阈值 0.75。`);

    for (const k of keys) {
      if ((size + 1) / capacity > 0.75) {
        const oldCap = capacity;
        capacity *= 2;
        const newBuckets: { key: number; val: string }[][] = Array.from({ length: capacity }, () => []);
        for (const ch of buckets) {
          for (const item of ch) {
            newBuckets[Math.abs(item.key) % capacity].push(item);
          }
        }
        buckets = newBuckets;
        emitChaining('rehash', 'rehash', `负载因子超过 0.75！触发 2 倍扩容（${oldCap} → ${capacity}）并重新计算所有键的 hash % ${capacity} 执行 Rehash 迁移。`);
      }
      const idx = Math.abs(k) % capacity;
      const conflict = buckets[idx].length > 0;
      buckets[idx].push({ key: k, val: `V${k % 100}` });
      size++;
      emitChaining(
        'write',
        'write',
        `插入 key=${k}：${k} % ${capacity} = ${idx}。${conflict ? '发生哈希冲突，挂载到桶内链表尾部！' : '桶为空，直接写入。'}`,
        idx,
        { key: String(k), hashExpr: `${k} % ${capacity}`, targetBucket: idx }
      );
    }
  } else {
    type Slot = { key: number; val: string; tombstone?: boolean } | null;
    let slots: Slot[] = Array(capacity).fill(null);
    let size = 0;

    const emitOpen = (
      tag: 'init' | 'compare' | 'write' | 'rehash' | 'warning',
      anchor: string,
      msg: string,
      highlightIdx = -1,
      highlightState: SemanticState = 'compare',
      beam?: { key: string; hashExpr: string; targetBucket: number },
      warning?: string
    ) => {
      tracer.emit({
        semanticTag: tag,
        isMajorStep: true,
        anchor,
        variables: {
          strategy: strategy === 'open_quadratic' ? '开放寻址-平方探测' : '开放寻址-线性探测',
          capacity,
          size,
          loadFactor: (size / capacity).toFixed(2),
        },
        scenes: [
          {
            id: 'hash-open',
            title: `开放寻址哈希表（负载因子 ${(size / capacity).toFixed(2)}）`,
            kind: 'array',
            displayMode: 'buckets',
            items: [],
            hashBeam: beam,
            buckets: slots.map((slot, idx) => ({
              index: idx,
              label: `槽[${idx}]`,
              entries: slot
                ? [
                    {
                      id: `slot_${idx}`,
                      key: String(slot.key),
                      value: slot.tombstone ? 'DELETED' : slot.val,
                      tombstone: Boolean(slot.tombstone),
                      state: idx === highlightIdx ? highlightState : slot.tombstone ? 'conflict' : 'default',
                    },
                  ]
                : [],
            })),
          },
        ],
        warningBanner: warning,
        explanation: msg,
      });
    };

    emitOpen('init', 'init', `初始化容量 capacity=${capacity} 的开放寻址哈希表（所有元素直接存于桶数组中）。`);

    for (const k of keys) {
      if ((size + 1) / capacity > 0.75) {
        const oldCap = capacity;
        capacity *= 2;
        const oldSlots = slots;
        slots = Array(capacity).fill(null);
        for (const sl of oldSlots) {
          if (sl && !sl.tombstone) {
            let p = Math.abs(sl.key) % capacity;
            while (slots[p] !== null) p = (p + 1) % capacity;
            slots[p] = sl;
          }
        }
        emitOpen('rehash', 'rehash', `负载因子 > 0.75！触发 2 倍扩容（${oldCap} → ${capacity}）并重新 Rehash 迁移全部有效键值对。`);
      }

      const base = Math.abs(k) % capacity;
      let step = 0;
      let idx = base;
      while (slots[idx] !== null && !slots[idx]?.tombstone && slots[idx]?.key !== k) {
        emitOpen(
          'compare',
          'probe',
          `槽[${idx}] 已被 key=${slots[idx]!.key} 占用，发生冲突！继续${
            strategy === 'open_quadratic' ? `平方探测 (step²)` : `线性探测 (+1)`
          }。`,
          idx,
          'compare',
          { key: String(k), hashExpr: `${k} % ${capacity}`, targetBucket: base }
        );
        step++;
        idx = strategy === 'open_quadratic' ? (base + step * step) % capacity : (base + step) % capacity;
        if (step > capacity) break;
      }
      slots[idx] = { key: k, val: `V${k % 100}` };
      size++;
      emitOpen(
        'write',
        'write',
        `成功写入 key=${k} 到槽[${idx}]（共探测 ${step} 次冲突）。`,
        idx,
        'done',
        { key: String(k), hashExpr: `${k} % ${capacity}`, targetBucket: base }
      );
    }

    const occupiedIndices = slots.map((s, i) => (s && !s.tombstone ? i : -1)).filter((i) => i >= 0);
    if (occupiedIndices.length >= 2) {
      const delIdx = occupiedIndices[0];
      const delKey = slots[delIdx]!.key;
      const probeTargetIdx = occupiedIndices[1];
      const probeTargetKey = slots[probeTargetIdx]!.key;
      if (disableTombstone) {
        slots[delIdx] = null;
        emitOpen(
          'warning',
          'del',
          `[破坏实验] 直接将槽[${delIdx}](key=${delKey}) 置空为 null！现在查找后续因冲突落入槽[${probeTargetIdx}] 的 key=${probeTargetKey} 时，探测遇到 null 会提前误判“不存在”！`,
          delIdx,
          'conflict',
          undefined,
          '开放寻址直接置空删除会导致探测链断裂（必须使用 TOMBSTONE 懒删除标记）！'
        );
      } else {
        slots[delIdx] = { key: delKey, val: 'DELETED', tombstone: true };
        emitOpen(
          'write',
          'del',
          `删除 key=${delKey} 时在槽[${delIdx}] 留下“墓碑 (TOMBSTONE)”懒删除标记：后续查找 key=${probeTargetKey} 经过此处会继续向后探测，不会提前断链！`,
          delIdx,
          'conflict'
        );
      }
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
};
