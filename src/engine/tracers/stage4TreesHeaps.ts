import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { LanguageId, TreeNodeData } from '../../types/trace';
import { LessonTracerRunner } from './stage1Foundations';

function make071Templates(order: string): Record<LanguageId, string> {
  if (order === 'level') {
    return {
      cpp: `vector<int> levelOrder(TreeNode* root) {
    queue<TreeNode*> q;
    q.push(root); // @step:init @note:根节点入队
    vector<int> res;
    while (!q.empty()) {
        TreeNode* node = q.front(); q.pop();
        res.push_back(node->val); // @step:visit @note:按层从左到右出队记录
        if (node->left) q.push(node->left);
        if (node->right) q.push(node->right);
    }
    return res;
}`,
      python: `def level_order(root: TreeNode | None) -> list[int]:
    if not root: return []
    q = deque([root]) # @step:init @note:根节点入队
    res = []
    while q:
        node = q.popleft()
        res.append(node.val) # @step:visit @note:出队记录节点值
        if node.left: q.append(node.left)
        if node.right: q.append(node.right)
    return res`,
      java: `List<Integer> levelOrder(TreeNode root) {
    Queue<TreeNode> q = new LinkedList<>();
    q.offer(root); // @step:init
    List<Integer> res = new ArrayList<>();
    while (!q.isEmpty()) {
        TreeNode node = q.poll();
        res.add(node.val); // @step:visit
        if (node.left != null) q.offer(node.left);
        if (node.right != null) q.offer(node.right);
    }
    return res;
}`,
      javascript: `function levelOrder(root) {
    if (!root) return [];
    const q = [root], res = []; // @step:init
    while (q.length > 0) {
        const node = q.shift();
        res.push(node.val); // @step:visit
        if (node.left) q.push(node.left);
        if (node.right) q.push(node.right);
    }
    return res;
}`,
    };
  }
  if (order === 'in') {
    return {
      cpp: `void inOrder(TreeNode* root) {
    if (root == nullptr) return; // @step:init
    inOrder(root->left);         // @step:pass1 @note:第1次路过不记录，先深入左子树
    res.push_back(root->val);    // @step:visit @note:第2次路过（左子树返回后）记录节点
    inOrder(root->right);
}`,
      python: `def in_order(root: TreeNode | None):
    if root is None: return # @step:init
    in_order(root.left)     # @step:pass1 @note:先遍历左子树
    res.append(root.val)    # @step:visit @note:中序位置记录
    in_order(root.right)`,
      java: `void inOrder(TreeNode root) {
    if (root == null) return; // @step:init
    inOrder(root.left);       // @step:pass1
    res.add(root.val);        // @step:visit
    inOrder(root.right);
}`,
      javascript: `function inOrder(root) {
    if (!root) return; // @step:init
    inOrder(root.left); // @step:pass1
    res.push(root.val); // @step:visit
    inOrder(root.right);
}`,
    };
  }
  if (order === 'post') {
    return {
      cpp: `void postOrder(TreeNode* root) {
    if (root == nullptr) return; // @step:init
    postOrder(root->left);       // @step:pass1 @note:第1次路过，先深入左子树
    postOrder(root->right);      // @step:pass2 @note:第2次路过，再深入右子树
    res.push_back(root->val);    // @step:visit @note:第3次路过（左右子树均返回后）记录
}`,
      python: `def post_order(root: TreeNode | None):
    if root is None: return # @step:init
    post_order(root.left)   # @step:pass1
    post_order(root.right)  # @step:pass2
    res.append(root.val)    # @step:visit @note:后序位置记录`,
      java: `void postOrder(TreeNode root) {
    if (root == null) return; // @step:init
    postOrder(root.left);     // @step:pass1
    postOrder(root.right);    // @step:pass2
    res.add(root.val);        // @step:visit
}`,
      javascript: `function postOrder(root) {
    if (!root) return; // @step:init
    postOrder(root.left);  // @step:pass1
    postOrder(root.right); // @step:pass2
    res.push(root.val);    // @step:visit
}`,
    };
  }
  return {
    cpp: `void preOrder(TreeNode* root) {
    if (root == nullptr) return; // @step:init
    res.push_back(root->val);    // @step:visit @note:前序位置：初次路过即记录节点
    preOrder(root->left);        // @step:pass1
    preOrder(root->right);
}`,
    python: `def pre_order(root: TreeNode | None):
    if root is None: return # @step:init
    res.append(root.val)    # @step:visit @note:前序位置记录
    pre_order(root.left)    # @step:pass1
    pre_order(root.right)`,
    java: `void preOrder(TreeNode root) {
    if (root == null) return; // @step:init
    res.add(root.val);        // @step:visit
    preOrder(root.left);      // @step:pass1
    preOrder(root.right);
}`,
    javascript: `function preOrder(root) {
    if (!root) return; // @step:init
    res.push(root.val); // @step:visit
    preOrder(root.left); // @step:pass1
    preOrder(root.right);
}`,
  };
}

const RAW_07_2: Record<LanguageId, string> = {
  cpp: `// 下标从 0 开始的二叉树数组映射关系
int left(int i)   { return 2 * i + 1; } // @step:map @note:左子索引 2i+1
int right(int i)  { return 2 * i + 2; } // 右子索引 2i+2
int parent(int i) { return (i - 1) / 2; }`,
  python: `def left(i: int) -> int:
    return 2 * i + 1 # @step:map @note:左子 2i+1，右子 2i+2
def right(i: int) -> int:
    return 2 * i + 2
def parent(i: int) -> int:
    return (i - 1) // 2`,
  java: `int left(int i)   { return 2 * i + 1; } // @step:map
int right(int i)  { return 2 * i + 2; }
int parent(int i) { return (i - 1) / 2; }`,
  javascript: `const left = (i) => 2 * i + 1; // @step:map
const right = (i) => 2 * i + 2;
const parent = (i) => Math.floor((i - 1) / 2);`,
};

const RAW_07_3: Record<LanguageId, string> = {
  cpp: `TreeNode* insert(TreeNode* root, int num) {
    if (!root) return new TreeNode(num);
    if (num < root->val) root->left = insert(root->left, num); // @step:insert @note:BST 插入沿值域区间向下搜索
    else if (num > root->val) root->right = insert(root->right, num);
    return root;
}
TreeNode* remove(TreeNode* root, int num) {
    if (!root) return nullptr;
    if (num < root->val) root->left = remove(root->left, num);
    else if (num > root->val) root->right = remove(root->right, num);
    else {
        if (!root->left || !root->right) return root->left ? root->left : root->right;
        TreeNode* tmp = root->right;
        while (tmp->left) tmp = tmp->left; // @step:succ @note:度为2节点寻找右子树最小节点（中序后继）
        root->val = tmp->val;
        root->right = remove(root->right, tmp->val); // @step:del_done @note:替换后递归删去原后继
    }
    return root;
}`,
  python: `def insert(root, num):
    if not root: return TreeNode(num)
    if num < root.val: root.left = insert(root.left, num) # @step:insert
    elif num > root.val: root.right = insert(root.right, num)
    return root
def remove(root, num):
    if not root: return None
    if num < root.val: root.left = remove(root.left, num)
    elif num > root.val: root.right = remove(root.right, num)
    else:
        if not root.left or not root.right: return root.left or root.right
        tmp = root.right
        while tmp.left: tmp = tmp.left # @step:succ @note:寻找中序后继
        root.val = tmp.val
        root.right = remove(root.right, tmp.val) # @step:del_done
    return root`,
  java: `TreeNode insert(TreeNode root, int num) {
    if (root == null) return new TreeNode(num);
    if (num < root.val) root.left = insert(root.left, num); // @step:insert
    else if (num > root.val) root.right = insert(root.right, num);
    return root;
}
TreeNode remove(TreeNode root, int num) {
    if (root == null) return null;
    if (num < root.val) root.left = remove(root.left, num);
    else if (num > root.val) root.right = remove(root.right, num);
    else {
        if (root.left == null || root.right == null) return root.left != null ? root.left : root.right;
        TreeNode tmp = root.right;
        while (tmp.left != null) tmp = tmp.left; // @step:succ
        root.val = tmp.val;
        root.right = remove(root.right, tmp.val); // @step:del_done
    }
    return root;
}`,
  javascript: `function insert(root, num) {
    if (!root) return { val: num, left: null, right: null };
    if (num < root.val) root.left = insert(root.left, num); // @step:insert
    else if (num > root.val) root.right = insert(root.right, num);
    return root;
}
function remove(root, num) {
    if (!root) return null;
    if (num < root.val) root.left = remove(root.left, num);
    else if (num > root.val) root.right = remove(root.right, num);
    else {
        if (!root.left || !root.right) return root.left || root.right;
        let tmp = root.right;
        while (tmp.left) tmp = tmp.left; // @step:succ
        root.val = tmp.val;
        root.right = remove(root.right, tmp.val); // @step:del_done
    }
    return root;
}`,
};

const RAW_07_4: Record<LanguageId, string> = {
  cpp: `TreeNode* rotate(TreeNode* node) {
    int bf = balanceFactor(node); // @step:unbalanced @note:计算平衡因子 bf = 左高 - 右高
    if (bf > 1) {
        if (balanceFactor(node->left) >= 0) return rightRotate(node); // @step:ll_right @note:LL 型直接右旋
        else {
            node->left = leftRotate(node->left); // @step:lr_1 @note:LR 第 1 步：左子节点左旋
            return rightRotate(node);            // @step:lr_2 @note:LR 第 2 步：失衡节点右旋
        }
    }
    if (bf < -1) {
        if (balanceFactor(node->right) <= 0) return leftRotate(node); // @step:rr_left @note:RR 型直接左旋
        else {
            node->right = rightRotate(node->right); // @step:rl_1 @note:RL 第 1 步：右子节点右旋
            return leftRotate(node);              // @step:rl_2 @note:RL 第 2 步：失衡节点左旋
        }
    }
    return node; // @step:balanced
}`,
  python: `def rotate(node):
    bf = balance_factor(node) # @step:unbalanced @note:计算平衡因子
    if bf > 1:
        if balance_factor(node.left) >= 0: return right_rotate(node) # @step:ll_right
        node.left = left_rotate(node.left) # @step:lr_1
        return right_rotate(node) # @step:lr_2
    if bf < -1:
        if balance_factor(node.right) <= 0: return left_rotate(node) # @step:rr_left
        node.right = right_rotate(node.right) # @step:rl_1
        return left_rotate(node) # @step:rl_2
    return node # @step:balanced`,
  java: `TreeNode rotate(TreeNode node) {
    int bf = balanceFactor(node); // @step:unbalanced
    if (bf > 1) {
        if (balanceFactor(node.left) >= 0) return rightRotate(node); // @step:ll_right
        node.left = leftRotate(node.left); // @step:lr_1
        return rightRotate(node); // @step:lr_2
    }
    if (bf < -1) {
        if (balanceFactor(node.right) <= 0) return leftRotate(node); // @step:rr_left
        node.right = rightRotate(node.right); // @step:rl_1
        return leftRotate(node); // @step:rl_2
    }
    return node; // @step:balanced
}`,
  javascript: `function rotate(node) {
    const bf = balanceFactor(node); // @step:unbalanced
    if (bf > 1) {
        if (balanceFactor(node.left) >= 0) return rightRotate(node); // @step:ll_right
        node.left = leftRotate(node.left); // @step:lr_1
        return rightRotate(node); // @step:lr_2
    }
    if (bf < -1) {
        if (balanceFactor(node.right) <= 0) return leftRotate(node); // @step:rr_left
        node.right = rightRotate(node.right); // @step:rl_1
        return leftRotate(node); // @step:rl_2
    }
    return node; // @step:balanced
}`,
};

function make081Templates(mode: string): Record<LanguageId, string> {
  if (mode === 'topk') {
    return {
      cpp: `priority_queue<int, vector<int>, greater<int>> topKHeap(vector<int>& nums, int k) { // @step:init
    priority_queue<int, vector<int>, greater<int>> minHeap;
    for (int i = 0; i < k; i++) minHeap.push(nums[i]); // @step:fill @note:前 k 个元素直接填入小顶堆
    for (int i = k; i < nums.size(); i++) {
        if (nums[i] > minHeap.top()) { // @step:cmp @note:与小顶堆堆顶（第 K 大门槛）比较
            minHeap.pop();
            minHeap.push(nums[i]);     // @step:replace @note:淘汰堆顶，新元素入堆下沉
        }
    }
    return minHeap; // @step:done
}`,
      python: `def top_k_heap(nums: list[int], k: int) -> list[int]: # @step:init
    heap = []
    for i in range(k): heapq.heappush(heap, nums[i]) # @step:fill @note:初始化容量 k 小顶堆
    for i in range(k, len(nums)):
        if nums[i] > heap[0]: # @step:cmp @note:与堆顶门槛比较
            heapq.heapreplace(heap, nums[i]) # @step:replace @note:踢出堆顶并下沉新元素
    return heap # @step:done`,
      java: `PriorityQueue<Integer> topKHeap(int[] nums, int k) { // @step:init
    PriorityQueue<Integer> minHeap = new PriorityQueue<>();
    for (int i = 0; i < k; i++) minHeap.offer(nums[i]); // @step:fill
    for (int i = k; i < nums.length; i++) {
        if (nums[i] > minHeap.peek()) { // @step:cmp
            minHeap.poll();
            minHeap.offer(nums[i]); // @step:replace
        }
    }
    return minHeap; // @step:done
}`,
      javascript: `function topKHeap(nums, k) { // @step:init
    const minHeap = [];
    for (let i = 0; i < k; i++) pushMin(minHeap, nums[i]); // @step:fill
    for (let i = k; i < nums.length; i++) {
        if (nums[i] > minHeap[0]) { // @step:cmp
            minHeap[0] = nums[i];
            siftDownMin(minHeap, 0); // @step:replace
        }
    }
    return minHeap; // @step:done
}`,
    };
  }
  return {
    cpp: `void buildMaxHeap(vector<int>& heap) { // @step:init
    int n = heap.size();
    for (int start = n / 2 - 1; start >= 0; start--) {
        int i = start;
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, ma = i;
            if (l < n && heap[l] > heap[ma]) ma = l; // @step:cmp @note:在左右子节点中找出较大者
            if (r < n && heap[r] > heap[ma]) ma = r;
            if (ma == i) break;
            swap(heap[i], heap[ma]); // @step:swap @note:与较大子节点交换下沉
            i = ma;
        }
    }
    return; // @step:done @note:建堆完成，堆性质已在全树成立
}`,
    python: `def build_max_heap(heap: list[int]): # @step:init
    n = len(heap)
    for start in range(n // 2 - 1, -1, -1):
        i = start
        while True:
            l, r, ma = 2 * i + 1, 2 * i + 2, i
            if l < n and heap[l] > heap[ma]: ma = l # @step:cmp
            if r < n and heap[r] > heap[ma]: ma = r
            if ma == i: break
            heap[i], heap[ma] = heap[ma], heap[i] # @step:swap
            i = ma
    return heap # @step:done`,
    java: `void buildMaxHeap(int[] heap) { // @step:init
    int n = heap.length;
    for (int start = n / 2 - 1; start >= 0; start--) {
        int i = start;
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, ma = i;
            if (l < n && heap[l] > heap[ma]) ma = l; // @step:cmp
            if (r < n && heap[r] > heap[ma]) ma = r;
            if (ma == i) break;
            int t = heap[i]; heap[i] = heap[ma]; heap[ma] = t; // @step:swap
            i = ma;
        }
    }
    return; // @step:done
}`,
    javascript: `function buildMaxHeap(heap) { // @step:init
    const n = heap.length;
    for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
        let i = start;
        while (true) {
            const l = 2 * i + 1, r = 2 * i + 2;
            let ma = i;
            if (l < n && heap[l] > heap[ma]) ma = l; // @step:cmp
            if (r < n && heap[r] > heap[ma]) ma = r;
            if (ma === i) break;
            [heap[i], heap[ma]] = [heap[ma], heap[i]]; // @step:swap
            i = ma;
        }
    }
    return heap; // @step:done
}`,
  };
}

interface SimpleNode {
  id: string;
  val: number;
  left: SimpleNode | null;
  right: SimpleNode | null;
  height?: number;
}

function buildTreeFromLevelArray(arr: (number | null)[]): { root: SimpleNode | null; list: SimpleNode[] } {
  if (arr.length === 0 || arr[0] === null) return { root: null, list: [] };
  const nodes: (SimpleNode | null)[] = arr.map((v, i) =>
    v === null ? null : { id: `tn_${i}`, val: v, left: null, right: null }
  );
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    if (!nd) continue;
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < nodes.length) nd.left = nodes[l];
    if (r < nodes.length) nd.right = nodes[r];
  }
  return { root: nodes[0], list: nodes.filter((x): x is SimpleNode => x !== null) };
}

function serializeTree(
  root: SimpleNode | null,
  overrides: Record<string, Partial<TreeNodeData>> = {},
  rangeInfo = false
): TreeNodeData[] {
  const out: TreeNodeData[] = [];
  const dfs = (node: SimpleNode | null, minStr: string, maxStr: string) => {
    if (!node) return;
    const ov = overrides[node.id] ?? {};
    out.push({
      id: node.id,
      label: String(node.val),
      leftId: node.left ? node.left.id : null,
      rightId: node.right ? node.right.id : null,
      state: 'default',
      rangeLabel: rangeInfo ? `(${minStr}, ${maxStr})` : undefined,
      ...ov,
    });
    dfs(node.left, minStr, String(node.val));
    dfs(node.right, String(node.val), maxStr);
  };
  dfs(root, '-∞', '+∞');
  return out;
}

export const runStage4Lesson: LessonTracerRunner = (lessonId, input, controls) => {
  const tracer = new CodeTracer(3000);

  if (lessonId === '07-1-binary-tree-traversal') {
    const levelArr = Array.isArray(input.tree)
      ? (input.tree as (number | null)[])
      : [1, 2, 3, 4, 5, 6, 7];
    const order = String(controls.order ?? 'pre');
    const parsed = parseAnchoredTemplates(make071Templates(order));
    tracer.setAnchorMap(parsed.anchorMap);
    const { root } = buildTreeFromLevelArray(levelArr);
    const result: { id: string; label: string; state: 'done' }[] = [];
    const overrides: Record<string, Partial<TreeNodeData>> = {};

    const emitState = (tag: 'compare' | 'found' | 'init', anchor: string, msg: string, queueItems?: string[]) => {
      tracer.emit({
        semanticTag: tag,
        isMajorStep: true,
        comparisonsDelta: 1,
        auxSpaceUnits: Math.max(1, tracer.getStackDepth()),
        anchor,
        variables: { order, collected: result.map((r) => r.label).join(', ') },
        scenes: [
          {
            id: 'bt-traversal',
            title: `二叉树${order === 'pre' ? '前序' : order === 'in' ? '中序' : order === 'post' ? '后序' : '层序'}遍历`,
            kind: 'tree',
            rootId: root?.id ?? null,
            nodes: serializeTree(root, overrides),
            traversalResult: structuredClone(result),
            auxQueueOrStack: queueItems ? { label: '层序辅助队列 (Queue)', items: queueItems } : undefined,
          },
        ],
        explanation: msg,
      });
    };

    emitState('init', 'init', '准备遍历二叉树：前/中/后序区别在于“第几次路过节点时把值写入结果序列”。');

    if (order === 'level') {
      const q: SimpleNode[] = root ? [root] : [];
      while (q.length > 0) {
        const cur = q.shift()!;
        overrides[cur.id] = { state: 'done', visitBadge: `出队#${result.length + 1}` };
        result.push({ id: cur.id, label: String(cur.val), state: 'done' });
        if (cur.left) {
          q.push(cur.left);
          overrides[cur.left.id] = { state: 'compare', visitBadge: '入队' };
        }
        if (cur.right) {
          q.push(cur.right);
          overrides[cur.right.id] = { state: 'compare', visitBadge: '入队' };
        }
        emitState(
          'found',
          'visit',
          `层序遍历出队 ${cur.val} 并记录，同时将其非空子节点入队。`,
          q.map((x) => String(x.val))
        );
      }
    } else {
      const dfs = (node: SimpleNode | null) => {
        if (!node) return;
        tracer.pushFrame(`${order}Order`, `node=${node.val}`, { val: node.val }, { highlightIds: [node.id] });
        overrides[node.id] = { state: 'compare', visitBadge: '第1次路过(前)' };
        if (order === 'pre') {
          result.push({ id: node.id, label: String(node.val), state: 'done' });
          overrides[node.id] = { state: 'done', visitBadge: '前序记录!' };
          emitState('found', 'visit', `前序位置：初次到达节点 ${node.val}，立即写入结果序列。`);
        } else {
          emitState('compare', 'pass1', `第 1 次路过节点 ${node.val}（前序时机，当前暂不记录），继续深入左子树。`);
        }

        dfs(node.left);

        overrides[node.id] = { state: 'pivot', visitBadge: '第2次路过(中)' };
        if (order === 'in') {
          result.push({ id: node.id, label: String(node.val), state: 'done' });
          overrides[node.id] = { state: 'done', visitBadge: '中序记录!' };
          emitState('found', 'visit', `中序位置：节点 ${node.val} 的左子树已全部处理完毕，此时记录 ${node.val}！`);
        } else if (order === 'post') {
          emitState('compare', 'pass2', `第 2 次路过节点 ${node.val}（左子树返回），接下来转向右子树。`);
        }

        dfs(node.right);

        if (order === 'post') {
          result.push({ id: node.id, label: String(node.val), state: 'done' });
          overrides[node.id] = { state: 'done', visitBadge: '后序记录!' };
          emitState('found', 'visit', `后序位置：节点 ${node.val} 左右子树均已返回，第 3 次路过时记录 ${node.val}！`);
        }
        tracer.popFrame();
      };
      dfs(root);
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

  if (lessonId === '07-2-binary-tree-array') {
    const parsed = parseAnchoredTemplates(RAW_07_2);
    tracer.setAnchorMap(parsed.anchorMap);
    const arr = Array.isArray(input.tree) ? (input.tree as (number | null)[]) : [1, 2, 3, 4, null, 6, 7];
    const { root } = buildTreeFromLevelArray(arr);

    for (let i = 0; i < arr.length; i++) {
      if (arr[i] === null) continue;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      const p = i > 0 ? Math.floor((i - 1) / 2) : -1;
      const ov: Record<string, Partial<TreeNodeData>> = {
        [`tn_${i}`]: { state: 'pivot', visitBadge: `下标[${i}]` },
      };
      if (l < arr.length && arr[l] !== null) ov[`tn_${l}`] = { state: 'compare', visitBadge: `左2i+1=${l}` };
      if (r < arr.length && arr[r] !== null) ov[`tn_${r}`] = { state: 'compare', visitBadge: `右2i+2=${r}` };

      tracer.emit({
        semanticTag: 'compare',
        isMajorStep: true,
        comparisonsDelta: 1,
        anchor: 'map',
        variables: {
          index: i,
          val: arr[i]!,
          leftIdx: l < arr.length ? l : '越界',
          rightIdx: r < arr.length ? r : '越界',
          parentIdx: p >= 0 ? p : '根节点无父',
        },
        scenes: [
          {
            id: 'tree-view',
            title: '二叉树链式视图（注意 null 占位空洞）',
            kind: 'tree',
            rootId: root?.id ?? null,
            nodes: serializeTree(root, ov),
          },
          {
            id: 'array-view',
            title: '对应一维数组表示（0-based 索引公式联动）',
            kind: 'array',
            displayMode: 'boxes',
            items: arr.map((v, idx) => ({
              id: `tn_${idx}`,
              value: v === null ? 'null' : v,
              state: idx === i ? 'pivot' : idx === l || idx === r ? 'compare' : v === null ? 'eliminated' : 'default',
            })),
            pointers: [
              { name: 'i', index: i, color: 'pivot' },
              ...(l < arr.length ? [{ name: '2i+1', index: l, color: 'compare' as const }] : []),
              ...(r < arr.length ? [{ name: '2i+2', index: r, color: 'compare' as const }] : []),
            ],
          },
        ],
        explanation: `选中下标 i=${i} (值=${arr[i]})：左子节点位于 2*${i}+1=${l}，右子节点位于 2*${i}+2=${r}。若树非完全二叉树，数组会保留大量 null 占位空洞。`,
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

  if (lessonId === '07-3-binary-search-tree') {
    const parsed = parseAnchoredTemplates(RAW_07_3);
    tracer.setAnchorMap(parsed.anchorMap);
    const seq = Array.isArray(input.nums) ? input.nums.map(Number) : [8, 4, 12, 2, 6, 10, 14];
    const deleteVal = Number(input.deleteVal ?? seq[1] ?? 4);
    let root: SimpleNode | null = null;
    let seqId = 0;

    const insertBst = (node: SimpleNode | null, val: number): SimpleNode => {
      if (!node) return { id: `bst_${++seqId}`, val, left: null, right: null };
      if (val < node.val) node.left = insertBst(node.left, val);
      else if (val > node.val) node.right = insertBst(node.right, val);
      return node;
    };

    for (const v of seq) {
      root = insertBst(root, v);
      const isSkewed = seq.every((x, i) => i === 0 || x >= seq[i - 1]);
      tracer.emit({
        semanticTag: 'write',
        isMajorStep: true,
        comparisonsDelta: 1,
        swapsDelta: 1,
        anchor: 'insert',
        variables: { inserted: v, skewedDegeneration: isSkewed ? '警告:正退化为链表' : '正常' },
        scenes: [
          {
            id: 'bst-tree',
            title: '二叉搜索树 BST（附带节点合法值域区间）',
            kind: 'tree',
            rootId: root.id,
            nodes: serializeTree(root, {}, true),
          },
        ],
        warningBanner:
          isSkewed && seq.length >= 4
            ? '输入完全升序序列导致 BST 退化为单边斜树（链表），查找复杂度从 O(log n) 退化为 O(n)！'
            : undefined,
        explanation: `插入 ${v} 到 BST：每向左走收紧上界 max，每向右走收紧下界 min。`,
      });
    }

    const findNode = (n: SimpleNode | null, target: number): SimpleNode | null => {
      if (!n) return null;
      if (n.val === target) return n;
      return target < n.val ? findNode(n.left, target) : findNode(n.right, target);
    };
    const targetNode = findNode(root, deleteVal);
    if (targetNode && targetNode.left && targetNode.right) {
      let succ = targetNode.right;
      while (succ.left) succ = succ.left;
      tracer.emit({
        semanticTag: 'compare',
        isMajorStep: true,
        comparisonsDelta: 2,
        anchor: 'succ',
        variables: { deleting: deleteVal, successor: succ.val },
        scenes: [
          {
            id: 'bst-tree',
            title: `删除度为 2 的节点 ${deleteVal}：定位右子树最小节点（中序后继）`,
            kind: 'tree',
            rootId: root!.id,
            nodes: serializeTree(
              root,
              {
                [targetNode.id]: { state: 'conflict', visitBadge: '待删(度=2)' },
                [succ.id]: { state: 'done', visitBadge: '中序后继' },
              },
              true
            ),
          },
        ],
        explanation: `节点 ${deleteVal} 拥有左右两个子节点（度为 2）：必须向右子树寻找最左下节点 ${succ.val} 作为中序后继来顶替，才能维持 BST 左小右大性质！`,
      });

      const succVal = succ.val;
      const removeRec = (n: SimpleNode | null, val: number): SimpleNode | null => {
        if (!n) return null;
        if (val < n.val) n.left = removeRec(n.left, val);
        else if (val > n.val) n.right = removeRec(n.right, val);
        else {
          if (!n.left || !n.right) return n.left ?? n.right;
          let t = n.right;
          while (t.left) t = t.left;
          n.val = t.val;
          n.right = removeRec(n.right, t.val);
        }
        return n;
      };
      root = removeRec(root, deleteVal);
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'del_done',
        variables: { replacedWith: succVal },
        scenes: [
          {
            id: 'bst-tree',
            title: `已用后继 ${succVal} 替换并删除原叶节点`,
            kind: 'tree',
            rootId: root?.id ?? null,
            nodes: serializeTree(root, {}, true),
          },
        ],
        explanation: `完成替换：原 ${deleteVal} 位置的值已更新为 ${succVal}，并递归删除了原来的后继节点。`,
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

  if (lessonId === '07-4-avl-tree') {
    const parsed = parseAnchoredTemplates(RAW_07_4);
    tracer.setAnchorMap(parsed.anchorMap);
    const seq = Array.isArray(input.nums) ? input.nums.map(Number) : [10, 20, 30, 25, 22];
    let idCounter = 0;

    const getH = (n: SimpleNode | null): number => (n ? n.height ?? 0 : -1);
    const updateH = (n: SimpleNode) => {
      n.height = 1 + Math.max(getH(n.left), getH(n.right));
    };
    const getBf = (n: SimpleNode | null) => (n ? getH(n.left) - getH(n.right) : 0);

    const serializeAvl = (root: SimpleNode | null, highlightIds: Record<string, Partial<TreeNodeData>> = {}): TreeNodeData[] => {
      const out: TreeNodeData[] = [];
      const walk = (n: SimpleNode | null) => {
        if (!n) return;
        out.push({
          id: n.id,
          label: String(n.val),
          leftId: n.left?.id ?? null,
          rightId: n.right?.id ?? null,
          height: getH(n),
          balanceFactor: getBf(n),
          state: Math.abs(getBf(n)) >= 2 ? 'conflict' : 'default',
          ...(highlightIds[n.id] ?? {}),
        });
        walk(n.left);
        walk(n.right);
      };
      walk(root);
      return out;
    };

    const rightRotate = (node: SimpleNode): SimpleNode => {
      const child = node.left!;
      const grand = child.right;
      child.right = node;
      node.left = grand;
      updateH(node);
      updateH(child);
      return child;
    };

    const leftRotate = (node: SimpleNode): SimpleNode => {
      const child = node.right!;
      const grand = child.left;
      child.left = node;
      node.right = grand;
      updateH(node);
      updateH(child);
      return child;
    };

    let root: SimpleNode | null = null;

    const insertAvl = (node: SimpleNode | null, val: number): SimpleNode => {
      if (!node) return { id: `avl_${++idCounter}`, val, left: null, right: null, height: 0 };
      if (val < node.val) node.left = insertAvl(node.left, val);
      else if (val > node.val) node.right = insertAvl(node.right, val);
      else return node;
      updateH(node);
      const bf = getBf(node);
      if (Math.abs(bf) >= 2) {
        tracer.emit({
          semanticTag: 'warning',
          isMajorStep: true,
          anchor: 'unbalanced',
          variables: { unbalancedNode: node.val, bf, height: getH(node) },
          scenes: [
            {
              id: 'avl-tree',
              title: `发现失衡节点 ${node.val} (平衡因子 bf=${bf})`,
              kind: 'tree',
              rootId: root?.id ?? node.id,
              nodes: serializeAvl(root ?? node, { [node.id]: { state: 'conflict' } }),
              rotationLabel:
                bf > 1
                  ? getBf(node.left) >= 0
                    ? 'LL型 → 需右旋'
                    : 'LR型 → 先左旋再右旋'
                  : getBf(node.right) <= 0
                  ? 'RR型 → 需左旋'
                  : 'RL型 → 先右旋再左旋',
            },
          ],
          explanation: `节点 ${node.val} 的平衡因子 bf = 左高 - 右高 = ${bf}（超出 [-1, 1]），触发 AVL 自平衡旋转！`,
        });
      }

      if (bf > 1) {
        if (getBf(node.left) >= 0) {
          const rotated = rightRotate(node);
          tracer.emit({
            semanticTag: 'rotate',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'll_right',
            variables: { rotation: 'LL 右旋', newSubRoot: rotated.val },
            scenes: [
              {
                id: 'avl-tree',
                title: 'LL 右旋完成（顺时针抬升左子节点）',
                kind: 'tree',
                rootId: rotated.id,
                nodes: serializeAvl(rotated, { [rotated.id]: { state: 'done' } }),
                rotationLabel: 'LL 右旋完成',
              },
            ],
            explanation: `对失衡节点 ${node.val} 执行右旋，子节点 ${rotated.val} 成为新子根并更新节点高度。`,
          });
          return rotated;
        } else {
          node.left = leftRotate(node.left!);
          tracer.emit({
            semanticTag: 'rotate',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'lr_1',
            variables: { rotation: 'LR 第1步：先对左子节点左旋' },
            scenes: [
              {
                id: 'avl-tree',
                title: 'LR 双旋第 1 步：左子节点左旋转化为 LL 型',
                kind: 'tree',
                rootId: node.id,
                nodes: serializeAvl(node, { [node.left.id]: { state: 'swap' } }),
                rotationLabel: 'LR 步骤1: 子节点左旋',
              },
            ],
            explanation: `LR 双旋拆解第 1 步：先对 ${node.val} 的左子节点执行左旋，将其拉直为标准 LL 型。`,
          });
          const rotated = rightRotate(node);
          tracer.emit({
            semanticTag: 'rotate',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'lr_2',
            variables: { rotation: 'LR 第2步：对失衡节点右旋', newSubRoot: rotated.val },
            scenes: [
              {
                id: 'avl-tree',
                title: 'LR 双旋第 2 步：失衡节点右旋恢复平衡',
                kind: 'tree',
                rootId: rotated.id,
                nodes: serializeAvl(rotated, { [rotated.id]: { state: 'done' } }),
                rotationLabel: 'LR 步骤2: 右旋完成',
              },
            ],
            explanation: `LR 双旋拆解第 2 步：对 ${node.val} 执行右旋，子树高度重新平衡！`,
          });
          return rotated;
        }
      }

      if (bf < -1) {
        if (getBf(node.right) <= 0) {
          const rotated = leftRotate(node);
          tracer.emit({
            semanticTag: 'rotate',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'rr_left',
            variables: { rotation: 'RR 左旋', newSubRoot: rotated.val },
            scenes: [
              {
                id: 'avl-tree',
                title: 'RR 左旋完成（逆时针抬升右子节点）',
                kind: 'tree',
                rootId: rotated.id,
                nodes: serializeAvl(rotated, { [rotated.id]: { state: 'done' } }),
                rotationLabel: 'RR 左旋完成',
              },
            ],
            explanation: `对失衡节点 ${node.val} 执行左旋，子节点 ${rotated.val} 成为新子根。`,
          });
          return rotated;
        } else {
          node.right = rightRotate(node.right!);
          tracer.emit({
            semanticTag: 'rotate',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'rl_1',
            variables: { rotation: 'RL 第1步：先对右子节点右旋' },
            scenes: [
              {
                id: 'avl-tree',
                title: 'RL 双旋第 1 步：右子节点右旋转化为 RR 型',
                kind: 'tree',
                rootId: node.id,
                nodes: serializeAvl(node, { [node.right.id]: { state: 'swap' } }),
                rotationLabel: 'RL 步骤1: 子节点右旋',
              },
            ],
            explanation: `RL 双旋拆解第 1 步：先对 ${node.val} 的右子节点执行右旋，拉直为 RR 型。`,
          });
          const rotated = leftRotate(node);
          tracer.emit({
            semanticTag: 'rotate',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'rl_2',
            variables: { rotation: 'RL 第2步：对失衡节点左旋', newSubRoot: rotated.val },
            scenes: [
              {
                id: 'avl-tree',
                title: 'RL 双旋第 2 步：失衡节点左旋恢复平衡',
                kind: 'tree',
                rootId: rotated.id,
                nodes: serializeAvl(rotated, { [rotated.id]: { state: 'done' } }),
                rotationLabel: 'RL 步骤2: 左旋完成',
              },
            ],
            explanation: `RL 双旋拆解第 2 步：对 ${node.val} 执行左旋，AVL 树恢复平衡！`,
          });
          return rotated;
        }
      }
      return node;
    };

    for (const v of seq) {
      root = insertAvl(root, v);
      tracer.emit({
        semanticTag: 'write',
        isMajorStep: true,
        anchor: 'balanced',
        variables: { inserted: v, treeHeight: getH(root) },
        scenes: [
          {
            id: 'avl-tree',
            title: `AVL 树当前状态（已插入 ${v}，树高 h=${getH(root)}）`,
            kind: 'tree',
            rootId: root.id,
            nodes: serializeAvl(root),
          },
        ],
        explanation: `插入 ${v} 并沿路径更新高度完成，所有节点平衡因子均在 [-1, 1] 范围内。`,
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

  // 08-1-heap-and-topk
  const nums = Array.isArray(input.nums) ? input.nums.map(Number) : [3, 9, 2, 1, 4, 8, 6];
  const mode = String(controls.mode ?? 'heapify');
  const k = Math.max(1, Math.min(nums.length, Number(input.k ?? 3)));
  const parsed = parseAnchoredTemplates(make081Templates(mode));
  tracer.setAnchorMap(parsed.anchorMap);
  const heap = [...nums];

  const emitHeap = (
    arr: number[],
    title: string,
    msg: string,
    tag: 'init' | 'compare' | 'swap' | 'complete',
    anchor: string,
    highlightIdx: number[] = [],
    swapIdx: number[] = []
  ) => {
    const { root } = buildTreeFromLevelArray(arr);
    const ov: Record<string, Partial<TreeNodeData>> = {};
    for (const hi of highlightIdx) ov[`tn_${hi}`] = { state: 'compare' };
    for (const si of swapIdx) ov[`tn_${si}`] = { state: 'swap' };
    tracer.emit({
      semanticTag: tag,
      isMajorStep: true,
      anchor,
      variables: { heapSize: arr.length, heapTop: arr[0] ?? '空' },
      scenes: [
        {
          id: 'heap-tree',
          title: `${title} — 堆树形视图`,
          kind: 'tree',
          rootId: root?.id ?? null,
          nodes: serializeTree(root, ov),
        },
        {
          id: 'heap-arr',
          title: '底层数组存储 (2i+1 / 2i+2)',
          kind: 'array',
          displayMode: 'boxes',
          items: arr.map((v, idx) => ({
            id: `tn_${idx}`,
            value: v,
            state: swapIdx.includes(idx) ? 'swap' : highlightIdx.includes(idx) ? 'compare' : 'default',
          })),
        },
      ],
      explanation: msg,
    });
  };

  if (mode === 'topk') {
    const minHeap: number[] = [];
    const siftUpMin = (arr: number[], idx: number) => {
      while (idx > 0) {
        const p = Math.floor((idx - 1) / 2);
        tracer.addMetrics(1, 0);
        if (arr[idx] >= arr[p]) break;
        [arr[idx], arr[p]] = [arr[p], arr[idx]];
        tracer.addMetrics(0, 1);
        idx = p;
      }
    };
    const siftDownMin = (arr: number[], idx: number) => {
      const n = arr.length;
      while (true) {
        const l = 2 * idx + 1;
        const r = 2 * idx + 2;
        let sm = idx;
        if (l < n) {
          tracer.addMetrics(1, 0);
          if (arr[l] < arr[sm]) sm = l;
        }
        if (r < n) {
          tracer.addMetrics(1, 0);
          if (arr[r] < arr[sm]) sm = r;
        }
        if (sm === idx) break;
        [arr[idx], arr[sm]] = [arr[sm], arr[idx]];
        tracer.addMetrics(0, 1);
        idx = sm;
      }
    };

    emitHeap([], `Top-${k} 过滤器`, `求前 ${k} 大元素应使用容量为 ${k} 的【小顶堆】！堆顶是第 ${k} 大的“守门员门槛”。`, 'init', 'init');
    for (const val of nums) {
      if (minHeap.length < k) {
        minHeap.push(val);
        siftUpMin(minHeap, minHeap.length - 1);
        emitHeap([...minHeap], `Top-${k} 小顶堆填充中`, `元素 ${val} 直接入堆（未满 ${k} 个），当前堆顶门槛 = ${minHeap[0]}。`, 'swap', 'fill', [], [0]);
      } else if (val > minHeap[0]) {
        tracer.addMetrics(1, 0);
        const kicked = minHeap[0];
        minHeap[0] = val;
        siftDownMin(minHeap, 0);
        emitHeap([...minHeap], `Top-${k} 淘汰更新`, `新元素 ${val} > 堆顶门槛 ${kicked}！踢出 ${kicked} 并让 ${val} 从堆顶下沉（Sift Down）。`, 'swap', 'replace', [], [0]);
      } else {
        tracer.addMetrics(1, 0);
        emitHeap([...minHeap], `Top-${k} 直接淘汰`, `新元素 ${val} ≤ 堆顶门槛 ${minHeap[0]}，无需入堆，直接淘汰！`, 'compare', 'cmp', [0]);
      }
    }
    emitHeap([...minHeap], `Top-${k} 计算完成`, `最终小顶堆中保留的 [${minHeap.join(', ')}] 即全部数据流中最大的 ${k} 个元素！复杂度 O(n log k)。`, 'complete', 'done');
  } else {
    emitHeap([...heap], '自底向上建大顶堆 O(n)', `从最后一个非叶节点下标 ${Math.floor(heap.length / 2) - 1} 开始倒序执行下沉 (Sift Down)。`, 'init', 'init');
    for (let start = Math.floor(heap.length / 2) - 1; start >= 0; start--) {
      let i = start;
      while (true) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        let ma = i;
        if (l < heap.length) {
          tracer.addMetrics(1, 0);
          if (heap[l] > heap[ma]) ma = l;
        }
        if (r < heap.length) {
          tracer.addMetrics(1, 0);
          if (heap[r] > heap[ma]) ma = r;
        }
        if (ma === i) break;
        emitHeap([...heap], '大顶堆下沉比较', `节点 [${i}]=${heap[i]} 小于子节点 [${ma}]=${heap[ma]}，准备交换下沉。`, 'compare', 'cmp', [i, ma]);
        [heap[i], heap[ma]] = [heap[ma], heap[i]];
        tracer.addMetrics(0, 1);
        emitHeap([...heap], '大顶堆下沉交换', `交换 [${i}] 与 [${ma}]，继续向下检查子树堆性质。`, 'swap', 'swap', [], [i, ma]);
        i = ma;
      }
    }
    emitHeap([...heap], '大顶堆构建完成', `堆顶元素 ${heap[0]} 为全局最大值！自底向上建堆时间复杂度为紧确 O(n)。`, 'complete', 'done');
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
