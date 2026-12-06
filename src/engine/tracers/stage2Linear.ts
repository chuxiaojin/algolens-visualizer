import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { ArrayItem, LanguageId, LinkedListNode, MemorySnapshot } from '../../types/trace';
import { LessonTracerRunner } from './stage1Foundations';

function make041Templates(op: string): Record<LanguageId, string> {
  if (op === 'expand') {
    return {
      cpp: `vector<int> extendCapacity(vector<int>& nums) { // @step:init
    int newCap = nums.size() * 2;
    vector<int> res(newCap); // 申请 2 倍连续内存空间
    for (int i = 0; i < nums.size(); i++) {
        res[i] = nums[i]; // @step:copy @note:逐个搬迁旧元素到新连续地址，单次耗时 O(n)
    }
    return res; // @step:done @note:释放旧数组，后续 append 均摊 O(1)
}`,
      python: `def extend_capacity(nums: list[int]) -> list[int]: # @step:init
    new_cap = len(nums) * 2
    res = [0] * new_cap
    for i in range(len(nums)):
        res[i] = nums[i] # @step:copy @note:搬迁旧元素到 2 倍新数组
    return res # @step:done`,
      java: `int[] extendCapacity(int[] nums) { // @step:init
    int[] res = new int[nums.length * 2];
    for (int i = 0; i < nums.length; i++) {
        res[i] = nums[i]; // @step:copy @note:逐个搬迁
    }
    return res; // @step:done
}`,
      javascript: `function extendCapacity(nums) { // @step:init
    const res = new Array(nums.length * 2);
    for (let i = 0; i < nums.length; i++) {
        res[i] = nums[i]; // @step:copy @note:搬迁至 2 倍新空间
    }
    return res; // @step:done
}`,
    };
  }
  return {
    cpp: `void insert(int* nums, int size, int num, int index) { // @step:init
    for (int i = size - 1; i > index; i--) {
        nums[i] = nums[i - 1]; // @step:shift @note:必须倒序右移，避免覆盖尚未搬迁的元素
    }
    nums[index] = num; // @step:write @note:O(1) 写入目标下标
}`,
    python: `def insert(nums: list[int], num: int, index: int): # @step:init
    for i in range(len(nums) - 1, index, -1):
        nums[i] = nums[i - 1] # @step:shift @note:倒序右移 O(n)
    nums[index] = num # @step:write`,
    java: `void insert(int[] nums, int num, int index) { // @step:init
    for (int i = nums.length - 1; i > index; i--) {
        nums[i] = nums[i - 1]; // @step:shift
    }
    nums[index] = num; // @step:write
}`,
    javascript: `function insert(nums, num, index) { // @step:init
    for (let i = nums.length - 1; i > index; i--) {
        nums[i] = nums[i - 1]; // @step:shift
    }
    nums[index] = num; // @step:write
}`,
  };
}

function make042Templates(wrongOrder: boolean): Record<LanguageId, string> {
  if (wrongOrder) {
    return {
      cpp: `void insertNodeBuggy(ListNode* n0, ListNode* P) { // @step:init
    // 错误：未先保存 n1，直接改写 n0->next！
    n0->next = P; // @bug @step:bug @note:先断前驱导致原后继 n1 及其后续节点彻底丢失，发生内存泄漏！
}`,
      python: `def insert_node_buggy(n0: ListNode, P: ListNode): # @step:init
    # 错误：直接覆盖 n0.next
    n0.next = P # @bug @step:bug @note:先改前驱导致后半段链表失联泄漏！`,
      java: `void insertNodeBuggy(ListNode n0, ListNode P) { // @step:init
    n0.next = P; // @bug @step:bug @note:丢失原后继节点引用！
}`,
      javascript: `function insertNodeBuggy(n0, P) { // @step:init
    n0.next = P; // @bug @step:bug @note:原后继地址丢失！
}`,
    };
  }
  return {
    cpp: `void insertNode(ListNode* n0, ListNode* P) { // @step:init
    ListNode* n1 = n0->next;
    P->next = n1; // @step:step1 @note:关键第 1 步：新节点 P 先连上原后继 n1
    n0->next = P; // @step:step2 @note:关键第 2 步：前驱 n0 再改指 P，插入完成 O(1)
}`,
    python: `def insert_node(n0: ListNode, P: ListNode): # @step:init
    n1 = n0.next
    P.next = n1 # @step:step1 @note:先连后继
    n0.next = P # @step:step2 @note:再改前驱`,
    java: `void insertNode(ListNode n0, ListNode P) { // @step:init
    ListNode n1 = n0.next;
    P.next = n1; // @step:step1
    n0.next = P; // @step:step2
}`,
    javascript: `function insertNode(n0, P) { // @step:init
    const n1 = n0.next;
    P.next = n1; // @step:step1
    n0.next = P; // @step:step2
}`,
  };
}

function make043Templates(structure: string): Record<LanguageId, string> {
  if (structure === 'linked_list') {
    return {
      cpp: `int linkedListSum(ListNode* head) {
    int sum = 0;
    for (ListNode* p = head; p != nullptr; p = p->next) { // @step:visit @note:节点地址离散跳跃，频频触发 Cache Miss
        sum += p->val;
    }
    return sum;
}`,
      python: `def linked_list_sum(head):
    total, p = 0, head
    while p is not None: # @step:visit @note:离散指针跳转导致频繁 Cache Miss
        total += p.val
        p = p.next
    return total`,
      java: `int linkedListSum(ListNode head) {
    int sum = 0;
    for (ListNode p = head; p != null; p = p.next) { // @step:visit
        sum += p.val;
    }
    return sum;
}`,
      javascript: `function linkedListSum(head) {
    let sum = 0, p = head;
    while (p) { // @step:visit
        sum += p.val;
        p = p.next;
    }
    return sum;
}`,
    };
  }
  return {
    cpp: `int arraySum(int* arr, int n) {
    int sum = 0;
    for (int i = 0; i < n; i++) { // @step:visit @note:连续内存块被 L1 Cache Line 预取，触发连续 Cache Hit
        sum += arr[i];
    }
    return sum;
}`,
    python: `def array_sum(arr: list[int]) -> int:
    total = 0
    for x in arr: # @step:visit @note:空间局部性带来高 Cache Hit 率
        total += x
    return total`,
    java: `int arraySum(int[] arr) {
    int sum = 0;
    for (int v : arr) { // @step:visit
        sum += v;
    }
    return sum;
}`,
    javascript: `function arraySum(arr) {
    let sum = 0;
    for (let i = 0; i < arr.length; i++) { // @step:visit
        sum += arr[i];
    }
    return sum;
}`,
  };
}

function make051Templates(mode: string): Record<LanguageId, string> {
  if (mode === 'stack') {
    return {
      cpp: `void stackDemo(vector<int>& stk, int val) {
    stk.push_back(val); // @step:push @note:LIFO 后进先出：新元素压入栈顶
    int top = stk.back();
    stk.pop_back();     // @step:pop @note:从栈顶弹出最后压入的元素
}`,
      python: `def stack_demo(stk: list[int], val: int):
    stk.append(val) # @step:push @note:压入栈顶
    top = stk.pop() # @step:pop @note:弹出栈顶`,
      java: `void stackDemo(Deque<Integer> stk, int val) {
    stk.push(val); // @step:push
    int top = stk.pop(); // @step:pop
}`,
      javascript: `function stackDemo(stk, val) {
    stk.push(val); // @step:push
    const top = stk.pop(); // @step:pop
}`,
    };
  }
  return {
    cpp: `void push(int num) { // @step:init
    if (queSize == capacity) return;
    int rear = (front + queSize) % capacity; // @step:wrap @note:环形取模绕回数组起点，消除假溢出
    nums[rear] = num; // @step:push
    queSize++;
}
int pop() {
    int num = nums[front];
    front = (front + 1) % capacity; // @step:pop @note:队首指针同样取模前进
    queSize--;
    return num;
}`,
    python: `def push(self, num: int): # @step:init
    if self.size == self.capacity: return
    rear = (self.front + self.size) % self.capacity # @step:wrap @note:取模绕回下标 0
    self.nums[rear] = num # @step:push
    self.size += 1
def pop(self) -> int:
    num = self.nums[self.front]
    self.front = (self.front + 1) % self.capacity # @step:pop
    self.size -= 1
    return num`,
    java: `void push(int num) { // @step:init
    if (queSize == capacity) return;
    int rear = (front + queSize) % capacity; // @step:wrap
    nums[rear] = num; // @step:push
    queSize++;
}
int pop() {
    int num = nums[front];
    front = (front + 1) % capacity; // @step:pop
    queSize--;
    return num;
}`,
    javascript: `function push(num) { // @step:init
    if (queSize === capacity) return;
    const rear = (front + queSize) % capacity; // @step:wrap
    nums[rear] = num; // @step:push
    queSize++;
}
function pop() {
    const num = nums[front];
    front = (front + 1) % capacity; // @step:pop
    queSize--;
    return num;
}`,
  };
}

export const runStage2Lesson: LessonTracerRunner = (lessonId, input, controls, faults) => {
  const tracer = new CodeTracer(3000);

  if (lessonId === '04-1-array-and-list') {
    const raw = Array.isArray(input.nums) ? input.nums.map(Number) : [1, 3, 2, 5, 4];
    const mode = String(controls.operation ?? 'insert');
    const insertVal = Number(input.insertVal ?? 9);
    const insertIdx = Math.max(0, Math.min(raw.length - 1, Number(input.insertIdx ?? 2)));
    const parsed = parseAnchoredTemplates(make041Templates(mode));
    tracer.setAnchorMap(parsed.anchorMap);

    const buildMemory = (arr: (number | string)[]): MemorySnapshot => ({
      stackFrames: [
        {
          frameId: 'f0',
          title: 'main()',
          entries: [
            { name: 'nums', value: '0x100', pointsTo: 'heap_arr' },
            { name: 'size', value: String(arr.length) },
          ],
        },
      ],
      heapBlocks: [
        {
          id: 'heap_arr',
          address: '0x100',
          label: `连续数组 (${arr.length * 4}B)`,
          fields: arr.map((v, idx) => ({ key: `[${idx}]`, value: `${v} @0x${(0x100 + idx * 4).toString(16)}` })),
        },
      ],
      linearBlocks: arr.map((v, idx) => ({
        address: `0x${(0x100 + idx * 4).toString(16)}`,
        label: `nums[${idx}]`,
        value: String(v),
        state: 'default',
        kind: 'array',
      })),
    });

    if (mode === 'expand') {
      const cap1 = raw.length;
      const cap2 = cap1 * 2;
      const oldItems: ArrayItem[] = raw.map((v, idx) => ({
        id: `old_${idx}`,
        value: v,
        state: 'default',
        subLabel: `0x${(0x100 + idx * 4).toString(16)}`,
      }));
      tracer.emit({
        semanticTag: 'init',
        isMajorStep: true,
        anchor: 'init',
        variables: { size: cap1, capacity: cap1, extendRatio: 2 },
        memory: buildMemory(raw),
        scenes: [
          {
            id: 'old-arr',
            title: `旧数组已满 (size=${cap1}, capacity=${cap1})`,
            kind: 'array',
            displayMode: 'boxes',
            items: oldItems,
          },
        ],
        explanation: `列表已达到容量上限 ${cap1}，再次追加元素将触发 2 倍扩容：申请长度为 ${cap2} 的新连续内存。`,
      });

      const newArr: (number | string)[] = [...Array(cap2).fill('∅')];
      for (let i = 0; i < raw.length; i++) {
        newArr[i] = raw[i];
        tracer.emit({
          semanticTag: 'write',
          isMajorStep: true,
          swapsDelta: 1,
          auxSpaceUnits: cap2,
          anchor: 'copy',
          variables: { copiedIdx: i, value: raw[i], newCapacity: cap2 },
          memory: buildMemory(newArr),
          scenes: [
            {
              id: 'old-arr',
              title: '旧数组（等待释放）',
              kind: 'array',
              displayMode: 'boxes',
              items: raw.map((v, idx) => ({
                id: `old_${idx}`,
                value: v,
                state: idx <= i ? 'eliminated' : 'default',
              })),
            },
            {
              id: 'new-arr',
              title: `新 2 倍容量数组 (capacity=${cap2})`,
              kind: 'array',
              displayMode: 'boxes',
              items: newArr.map((v, idx) => ({
                id: `new_${idx}`,
                value: v,
                state: idx === i ? 'swap' : idx < i ? 'done' : 'default',
                subLabel: `0x${(0x200 + idx * 4).toString(16)}`,
              })),
            },
          ],
          explanation: `搬迁元素 nums[${i}] = ${raw[i]} 到新连续内存地址 0x${(0x200 + i * 4).toString(16)}。单次扩容耗时 O(n)，均摊到每次 append 仍为 O(1)。`,
        });
      }
      newArr[cap1] = insertVal;
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'done',
        variables: { newSize: cap1 + 1, newCapacity: cap2, appended: insertVal },
        memory: buildMemory(newArr),
        scenes: [
          {
            id: 'new-arr',
            title: `扩容并追加 ${insertVal} 完成`,
            kind: 'array',
            displayMode: 'boxes',
            items: newArr.map((v, idx) => ({
              id: `new_${idx}`,
              value: v,
              state: idx === cap1 ? 'done' : idx < cap1 ? 'default' : 'eliminated',
            })),
          },
        ],
        explanation: `释放旧数组内存，新元素 ${insertVal} 成功写入下标 ${cap1}，当前 size=${cap1 + 1}, capacity=${cap2}。`,
      });
    } else {
      const arr: (number | string)[] = [...raw, '∅'];
      tracer.emit({
        semanticTag: 'init',
        isMajorStep: true,
        anchor: 'init',
        variables: { insertIdx, insertVal, length: arr.length },
        memory: buildMemory(arr),
        scenes: [
          {
            id: 'arr-main',
            title: '静态数组连续内存视图（偏移公式 addr + i * 4）',
            kind: 'array',
            displayMode: 'boxes',
            items: arr.map((v, idx) => ({
              id: `a_${idx}`,
              value: v,
              state: idx === insertIdx ? 'pivot' : 'default',
              subLabel: `0x${(0x100 + idx * 4).toString(16)}`,
            })),
            pointers: [{ name: 'index', index: insertIdx, color: 'pivot' }],
          },
        ],
        explanation: `准备在下标 ${insertIdx} 插入元素 ${insertVal}：必须先把 [${insertIdx}..${arr.length - 2}] 的元素从后向前逐一右移，腾出空位。`,
      });

      for (let i = arr.length - 1; i > insertIdx; i--) {
        arr[i] = arr[i - 1];
        tracer.emit({
          semanticTag: 'swap',
          isMajorStep: true,
          swapsDelta: 1,
          anchor: 'shift',
          variables: { i, movedVal: arr[i] },
          memory: buildMemory(arr),
          scenes: [
            {
              id: 'arr-main',
              title: '多米诺右移搬迁',
              kind: 'array',
              displayMode: 'boxes',
              items: arr.map((v, idx) => ({
                id: `a_${idx}`,
                value: v,
                state: idx === i ? 'swap' : idx === i - 1 ? 'compare' : 'default',
                subLabel: `0x${(0x100 + idx * 4).toString(16)}`,
              })),
              pointers: [
                { name: 'i', index: i, color: 'swap' },
                { name: 'index', index: insertIdx, color: 'pivot' },
              ],
            },
          ],
          explanation: `右移：nums[${i}] = nums[${i - 1}] (${arr[i]})。`,
        });
      }

      arr[insertIdx] = insertVal;
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'write',
        variables: { insertIdx, insertVal },
        memory: buildMemory(arr),
        scenes: [
          {
            id: 'arr-main',
            title: '插入完成',
            kind: 'array',
            displayMode: 'boxes',
            items: arr.map((v, idx) => ({
              id: `a_${idx}`,
              value: v,
              state: idx === insertIdx ? 'done' : 'default',
              subLabel: `0x${(0x100 + idx * 4).toString(16)}`,
            })),
          },
        ],
        explanation: `腾位完毕，写入 nums[${insertIdx}] = ${insertVal}。数组随机访问 O(1)，但中间插入需搬移 O(n) 元素。`,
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
  }

  if (lessonId === '04-2-linked-list') {
    const vals = Array.isArray(input.nums) ? input.nums.map(Number) : [1, 3, 2, 5];
    const mode = String(controls.listMode ?? 'singly') as 'singly' | 'doubly' | 'circular';
    const newVal = Number(input.insertVal ?? 9);
    const wrongOrder = Boolean(faults.wrongPointerOrder);
    const parsed = parseAnchoredTemplates(make042Templates(wrongOrder));
    tracer.setAnchorMap(parsed.anchorMap);

    const nodes: LinkedListNode[] = vals.map((v, i) => ({
      id: `n_${i}`,
      val: v,
      address: `0x${(0x200 + i * 32 + (i % 2) * 16).toString(16)}`,
      nextId: i < vals.length - 1 ? `n_${i + 1}` : mode === 'circular' ? 'n_0' : null,
      prevId: mode === 'doubly' ? (i > 0 ? `n_${i - 1}` : null) : undefined,
      state: 'default',
    }));

    const newNode: LinkedListNode = {
      id: 'n_new',
      val: newVal,
      address: '0x3a8',
      nextId: null,
      prevId: mode === 'doubly' ? null : undefined,
      state: 'pivot',
    };

    const makeMem = (list: LinkedListNode[], dangling = false): MemorySnapshot => ({
      stackFrames: [
        {
          frameId: 'f0',
          title: 'insertNode(n0, P)',
          entries: [
            { name: 'n0', value: list[0]?.address ?? 'null', pointsTo: list[0]?.id },
            { name: 'P', value: newNode.address, pointsTo: newNode.id },
          ],
        },
      ],
      heapBlocks: list.map((nd) => ({
        id: nd.id,
        address: nd.address,
        label: `ListNode(${nd.val})`,
        fields: [
          { key: 'val', value: String(nd.val) },
          { key: 'next', value: nd.nextId ?? 'nullptr' },
        ],
        state: nd.state,
        leaked: nd.isLeaked,
      })),
      danglingWarnings: dangling ? ['n0->next 过早改指 P，导致原 n1 及其后续节点失去引用变成内存孤岛！'] : undefined,
    });

    tracer.emit({
      semanticTag: 'init',
      isMajorStep: true,
      anchor: 'init',
      variables: { n0: vals[0], newVal, wrongOrder },
      memory: makeMem([...nodes, newNode]),
      scenes: [
        {
          id: 'll-main',
          title: '链表堆区离散节点图',
          kind: 'linked-list',
          mode,
          nodes: [...nodes, newNode],
          pointers: [
            { name: 'n0', nodeId: 'n_0' },
            { name: 'P(新)', nodeId: 'n_new' },
          ],
        },
      ],
      explanation: `初始链表各节点离散分布在堆区。现欲在 n0(${vals[0]}) 与 n1(${vals[1] ?? 'null'}) 之间插入新节点 P(${newVal})。`,
    });

    if (wrongOrder) {
      nodes[0].nextId = 'n_new';
      nodes[0].state = 'conflict';
      for (let i = 1; i < nodes.length; i++) {
        nodes[i].state = 'conflict';
        nodes[i].isLeaked = true;
      }
      tracer.emit({
        semanticTag: 'warning',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'bug',
        variables: { error: '先断前驱 n0->next = P' },
        memory: makeMem([...nodes, newNode], true),
        scenes: [
          {
            id: 'll-main',
            title: '错误指针顺序演示：后半段链表丢失！',
            kind: 'linked-list',
            mode,
            nodes: [nodes[0], newNode, ...nodes.slice(1)],
            pointers: [
              { name: 'n0', nodeId: 'n_0' },
              { name: 'P', nodeId: 'n_new' },
            ],
            brokenEdgeWarning: '由于先执行了 n0->next = P，原本保存后继地址的指针已丢失，后续节点沦为内存泄漏孤岛！',
          },
        ],
        warningBanner: '指针改接顺序错误：先改前驱导致原后继节点链断裂、发生内存泄漏！',
        explanation: `错误演示：未先让 P->next 接住 n0->next，就直接修改 n0->next = P，结果 n1(${vals[1] ?? ''}) 及之后所有节点彻底失联！`,
      });
    } else {
      newNode.nextId = nodes.length > 1 ? 'n_1' : null;
      newNode.state = 'swap';
      tracer.emit({
        semanticTag: 'swap',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'step1',
        variables: { step: '1. P->next = n1' },
        memory: makeMem([nodes[0], newNode, ...nodes.slice(1)]),
        scenes: [
          {
            id: 'll-main',
            title: '步骤 1：新节点 P 先连上后继 n1',
            kind: 'linked-list',
            mode,
            nodes: [nodes[0], newNode, ...nodes.slice(1)],
            pointers: [
              { name: 'n0', nodeId: 'n_0' },
              { name: 'P', nodeId: 'n_new' },
            ],
          },
        ],
        explanation: `步骤 1：先让 P->next 指向 n1，安全接管后半段链表地址，避免链断。`,
      });

      nodes[0].nextId = 'n_new';
      if (mode === 'doubly' && nodes[1]) {
        newNode.prevId = 'n_0';
        nodes[1].prevId = 'n_new';
      }
      newNode.state = 'done';
      nodes[0].state = 'done';
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'step2',
        variables: { step: '2. n0->next = P' },
        memory: makeMem([nodes[0], newNode, ...nodes.slice(1)]),
        scenes: [
          {
            id: 'll-main',
            title: '步骤 2：前驱 n0 改指新节点 P（插入完成 O(1)）',
            kind: 'linked-list',
            mode,
            nodes: [nodes[0], newNode, ...nodes.slice(1)],
            pointers: [
              { name: 'n0', nodeId: 'n_0' },
              { name: 'P', nodeId: 'n_new' },
            ],
          },
        ],
        explanation: `步骤 2：将 n0->next 改指向 P。只需修改两个指针即完成插入，时间复杂度 O(1)！`,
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
  }

  if (lessonId === '04-3-memory-and-cache') {
    const mode = String(controls.structure ?? 'array');
    const parsed = parseAnchoredTemplates(make043Templates(mode));
    tracer.setAnchorMap(parsed.anchorMap);
    const vals = [10, 20, 30, 40, 50, 60];
    const blocks = vals.map((v, i) => ({
      addr: mode === 'array' ? `0x${(0x100 + i * 4).toString(16)}` : `0x${(0x100 + i * 37).toString(16)}`,
      val: String(v),
    }));

    let cacheStart = -1;
    let hits = 0;
    let misses = 0;
    for (let i = 0; i < vals.length; i++) {
      let status: 'hit' | 'miss' = 'miss';
      let cacheLine: string[] = [];
      if (mode === 'array') {
        if (cacheStart >= 0 && i >= cacheStart && i < cacheStart + 4) {
          status = 'hit';
          hits++;
        } else {
          status = 'miss';
          misses++;
          cacheStart = i;
        }
        cacheLine = [0, 1, 2, 3].map((off) =>
          cacheStart + off < vals.length ? `${vals[cacheStart + off]} (${blocks[cacheStart + off].addr})` : '空'
        );
      } else {
        status = 'miss';
        misses++;
        cacheLine = [`${vals[i]} (${blocks[i].addr})`, '相邻无关数据', '相邻无关数据', '相邻无关数据'];
      }
      const rate = `${Math.round((hits / (hits + misses)) * 100)}%`;
      tracer.emit({
        semanticTag: status === 'hit' ? 'found' : 'compare',
        isMajorStep: true,
        comparisonsDelta: 1,
        cacheHitsDelta: status === 'hit' ? 1 : 0,
        cacheMissesDelta: status === 'miss' ? 1 : 0,
        anchor: 'visit',
        variables: { mode: mode === 'array' ? '连续数组' : '离散链表', visiting: vals[i], status, hitRate: rate },
        scenes: [
          {
            id: 'cpu-cache',
            title: mode === 'array' ? '数组遍历：空间局部性与 L1 Cache 命中' : '链表遍历：地址跳跃导致频繁 Cache Miss',
            kind: 'special',
            variant: 'cpu_cache',
            payload: {
              cacheLine,
              status,
              hitRate: rate,
              memoryBlocks: blocks.map((b, idx) => ({ ...b, active: idx === i })),
            },
          },
        ],
        explanation:
          status === 'hit'
            ? `访问 ${vals[i]} (${blocks[i].addr})：已在 L1 缓存行中！触发 Cache Hit（极快）。`
            : `访问 ${vals[i]} (${blocks[i].addr})：未在缓存行中（Cache Miss），CPU 从主存预取连续 4 个字长${
                mode === 'array' ? '，恰好把后续 3 个数组元素一起带入缓存！' : '，但链表下一节点在别处，预取全部落空！'
              }`,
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
  }

  // 05-1-stack-queue-deque
  const structure = String(controls.mode ?? 'circular_queue');
  const parsed = parseAnchoredTemplates(make051Templates(structure));
  tracer.setAnchorMap(parsed.anchorMap);
  const nums = Array.isArray(input.nums) ? input.nums.map(Number) : [10, 20, 30, 40];

  if (structure === 'stack') {
    const stack: number[] = [];
    for (let i = 0; i < nums.length; i++) {
      stack.push(nums[i]);
      tracer.emit({
        semanticTag: 'push',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'push',
        variables: { op: `push(${nums[i]})`, topIndex: stack.length - 1, size: stack.length },
        scenes: [
          {
            id: 'stack-view',
            title: '栈 (LIFO 后进先出) 动态压栈过程',
            kind: 'array',
            displayMode: 'boxes',
            items: stack.map((v, idx) => ({ id: `st_${idx}`, value: v, state: idx === stack.length - 1 ? 'swap' : 'default' })),
            pointers: [{ name: 'top', index: stack.length - 1, color: 'pivot' }],
          },
        ],
        explanation: `压栈 push(${nums[i]})：元素压入栈顶下标 ${stack.length - 1}。`,
      });
    }
    const popped = stack.pop();
    tracer.emit({
      semanticTag: 'pop',
      isMajorStep: true,
      swapsDelta: 1,
      anchor: 'pop',
      variables: { op: `pop() -> ${popped}`, size: stack.length },
      scenes: [
        {
          id: 'stack-view',
          title: '栈顶弹出 (LIFO)',
          kind: 'array',
          displayMode: 'boxes',
          items: stack.map((v, idx) => ({ id: `st_${idx}`, value: v, state: idx === stack.length - 1 ? 'done' : 'default' })),
          pointers: stack.length > 0 ? [{ name: 'top', index: stack.length - 1, color: 'pivot' }] : [],
        },
      ],
      explanation: `出栈 pop()：最后进入的 ${popped} 最先离开。`,
    });
  } else {
    const cap = 5;
    const buf: (number | string)[] = Array(cap).fill('∅');
    let front = 0;
    let size = 0;
    const emitRing = (tag: 'push' | 'pop' | 'init', anchor: string, msg: string) => {
      const rear = (front + size) % cap;
      tracer.emit({
        semanticTag: tag,
        isMajorStep: true,
        swapsDelta: 1,
        anchor,
        variables: { front, rear, size, capacity: cap, formula: `(${front} + ${size}) % ${cap} = ${rear}` },
        scenes: [
          {
            id: 'ring-queue',
            title: '环形数组队列 (Circular Array Queue)',
            kind: 'array',
            displayMode: 'circular',
            circularMeta: { capacity: cap, front, rear, size },
            items: buf.map((v, idx) => ({
              id: `rq_${idx}`,
              value: v,
              state: v === '∅' ? 'default' : idx === front ? 'done' : 'compare',
            })),
          },
        ],
        explanation: msg,
      });
    };

    emitRing('init', 'init', `初始化容量为 ${cap} 的环形数组队列，front=0, size=0。`);
    for (const v of nums.slice(0, 4)) {
      const rear = (front + size) % cap;
      buf[rear] = v;
      size++;
      emitRing('push', 'push', `入队 ${v} 到 rear=${rear}，现在 size=${size}。`);
    }
    for (let k = 0; k < 2; k++) {
      const out = buf[front];
      buf[front] = '∅';
      front = (front + 1) % cap;
      size--;
      emitRing('pop', 'pop', `队首 ${out} 出队，front 取模后移至 ${front}，前方腾出空槽！`);
    }
    for (const extra of [77, 88]) {
      const rear = (front + size) % cap;
      buf[rear] = extra;
      size++;
      emitRing('push', 'wrap', `关键绕环：rear = (front + size) % ${cap} = ${rear}！${extra} 绕回复用数组前端空槽，消除普通数组“假溢出”。`);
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
