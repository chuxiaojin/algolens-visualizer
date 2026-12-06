import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { LanguageId, MatrixCell, TreeNodeData } from '../../types/trace';
import { LessonTracerRunner } from './stage1Foundations';

function make121Templates(mode: string): Record<LanguageId, string> {
  if (mode === 'build_tree') {
    return {
      cpp: `TreeNode* dfs(vector<int>& preorder, unordered_map<int, int>& hmap, int i, int l, int r) {
    if (l > r) return nullptr;
    TreeNode* root = new TreeNode(preorder[i]); // @step:split @note:前序首元素即为当前子树根节点
    int m = hmap[preorder[i]];
    root->left = dfs(preorder, hmap, i + 1, l, m - 1);
    root->right = dfs(preorder, hmap, i + 1 + m - l, m + 1, r); // @step:done
    return root;
}`,
      python: `def dfs(preorder, hmap, i, l, r):
    if l > r: return None
    root = TreeNode(preorder[i]) # @step:split @note:前序定位根节点，中序切分左右区间
    m = hmap[preorder[i]]
    root.left = dfs(preorder, hmap, i + 1, l, m - 1)
    root.right = dfs(preorder, hmap, i + 1 + m - l, m + 1, r) # @step:done
    return root`,
      java: `TreeNode dfs(int[] preorder, Map<Integer, Integer> hmap, int i, int l, int r) {
    if (l > r) return null;
    TreeNode root = new TreeNode(preorder[i]); // @step:split
    int m = hmap.get(preorder[i]);
    root.left = dfs(preorder, hmap, i + 1, l, m - 1);
    root.right = dfs(preorder, hmap, i + 1 + m - l, m + 1, r); // @step:done
    return root;
}`,
      javascript: `function dfs(preorder, hmap, i, l, r) {
    if (l > r) return null;
    const root = { val: preorder[i], left: null, right: null }; // @step:split
    const m = hmap.get(preorder[i]);
    root.left = dfs(preorder, hmap, i + 1, l, m - 1);
    root.right = dfs(preorder, hmap, i + 1 + m - l, m + 1, r); // @step:done
    return root;
}`,
    };
  }
  return {
    cpp: `void hanoi(int i, char src, char buf, char tar) {
    if (i == 1) { move(src, tar); return; } // @step:base @note:最小子问题：仅剩 1 个盘直接搬运
    hanoi(i - 1, src, tar, buf);
    move(src, tar);              // @step:move_bottom @note:将最底大盘直接移至目标柱
    hanoi(i - 1, buf, src, tar);
}`,
    python: `def hanoi(i: int, src: str, buf: str, tar: str):
    if i == 1:
        move(src, tar); return # @step:base @note:最小子问题
    hanoi(i - 1, src, tar, buf)
    move(src, tar) # @step:move_bottom @note:搬运底盘
    hanoi(i - 1, buf, src, tar)`,
    java: `void hanoi(int i, char src, char buf, char tar) {
    if (i == 1) { move(src, tar); return; } // @step:base
    hanoi(i - 1, src, tar, buf);
    move(src, tar); // @step:move_bottom
    hanoi(i - 1, buf, src, tar);
}`,
    javascript: `function hanoi(i, src, buf, tar) {
    if (i === 1) { move(src, tar); return; } // @step:base
    hanoi(i - 1, src, tar, buf);
    move(src, tar); // @step:move_bottom
    hanoi(i - 1, buf, src, tar);
}`,
  };
}

function make131Templates(problem: string, disablePruning: boolean): Record<LanguageId, string> {
  if (problem === 'permutations') {
    return {
      cpp: `void backtrack(vector<int>& state, vector<int>& choices, vector<bool>& used) {
    if (state.size() == choices.size()) { res.push_back(state); return; } // @step:found @note:到达决策树叶子，收集全排列
    for (int i = 0; i < choices.size(); i++) {
        if (used[i]) continue;
        used[i] = true; state.push_back(choices[i]); // @step:choose @note:做出选择并记录路径
        backtrack(state, choices, used);
        used[i] = false; state.pop_back(); // @step:undo @note:撤销选择恢复现场
    }
}`,
      python: `def backtrack(state: list[int], choices: list[int], used: list[bool]):
    if len(state) == len(choices):
        res.append(list(state)); return # @step:found
    for i, c in enumerate(choices):
        if used[i]: continue
        used[i] = True; state.append(c) # @step:choose
        backtrack(state, choices, used)
        used[i] = False; state.pop() # @step:undo`,
      java: `void backtrack(List<Integer> state, int[] choices, boolean[] used) {
    if (state.size() == choices.length) { res.add(new ArrayList<>(state)); return; } // @step:found
    for (int i = 0; i < choices.length; i++) {
        if (used[i]) continue;
        used[i] = true; state.add(choices[i]); // @step:choose
        backtrack(state, choices, used);
        used[i] = false; state.remove(state.size() - 1); // @step:undo
    }
}`,
      javascript: `function backtrack(state, choices, used) {
    if (state.length === choices.length) { res.push([...state]); return; } // @step:found
    for (let i = 0; i < choices.length; i++) {
        if (used[i]) continue;
        used[i] = true; state.push(choices[i]); // @step:choose
        backtrack(state, choices, used);
        used[i] = false; state.pop(); // @step:undo
    }
}`,
    };
  }
  if (problem === 'subset_sum') {
    const pruneCpp = disablePruning
      ? '        // 未开启剪枝：即使 total > target 仍继续搜索 // @bug @step:prune'
      : '        if (total + choices[i] > target) break; // @step:prune @note:剪枝：累加和已超 target，直接终止后续分支';
    const prunePy = disablePruning
      ? '        # 未开启剪枝：继续无效展开 # @bug @step:prune'
      : '        if total + choices[i] > target: break # @step:prune @note:超出目标和立即剪枝';
    return {
      cpp: `void backtrack(vector<int>& state, int target, vector<int>& choices, int start, int total) {
    if (total == target) { res.push_back(state); return; } // @step:found
    for (int i = start; i < choices.size(); i++) {
${pruneCpp}
        if (i > start && choices[i] == choices[i - 1]) continue;
        state.push_back(choices[i]); // @step:choose
        backtrack(state, target, choices, i + 1, total + choices[i]);
        state.pop_back(); // @step:undo
    }
}`,
      python: `def backtrack(state, target, choices, start, total):
    if total == target:
        res.append(list(state)); return # @step:found
    for i in range(start, len(choices)):
${prunePy}
        if i > start and choices[i] == choices[i - 1]: continue
        state.append(choices[i]) # @step:choose
        backtrack(state, target, choices, i + 1, total + choices[i])
        state.pop() # @step:undo`,
      java: `void backtrack(List<Integer> state, int target, int[] choices, int start, int total) {
    if (total == target) { res.add(new ArrayList<>(state)); return; } // @step:found
    for (int i = start; i < choices.length; i++) {
${pruneCpp}
        if (i > start && choices[i] == choices[i - 1]) continue;
        state.add(choices[i]); // @step:choose
        backtrack(state, target, choices, i + 1, total + choices[i]);
        state.remove(state.size() - 1); // @step:undo
    }
}`,
      javascript: `function backtrack(state, target, choices, start, total) {
    if (total === target) { res.push([...state]); return; } // @step:found
    for (let i = start; i < choices.length; i++) {
${pruneCpp}
        if (i > start && choices[i] === choices[i - 1]) continue;
        state.push(choices[i]); // @step:choose
        backtrack(state, target, choices, i + 1, total + choices[i]);
        state.pop(); // @step:undo
    }
}`,
    };
  }

  const conflictLineCpp = disablePruning
    ? '        // 关闭冲突剪枝：盲目放置并向下展开无效棋盘 // @bug @step:prune'
    : '        if (hasConflict(row, col)) continue; // @step:prune @note:剪枝：同列或斜线冲突直接跳过';
  const conflictLinePy = disablePruning
    ? '        # 关闭冲突剪枝 # @bug @step:prune'
    : '        if has_conflict(row, col): continue # @step:prune';

  return {
    cpp: `void backtrack(int row, int n, vector<string>& state) {
    if (row == n) { res.push_back(state); return; } // @step:found
    for (int col = 0; col < n; col++) {
${conflictLineCpp}
        placeQueen(row, col);                // @step:choose @note:放置皇后并推进到下一行
        backtrack(row + 1, n, state);
        removeQueen(row, col);               // @step:undo @note:撤销皇后选择回溯
    }
}`,
    python: `def backtrack(row: int, n: int):
    if row == n:
        res.append(board.copy()); return # @step:found
    for col in range(n):
${conflictLinePy}
        place_queen(row, col) # @step:choose
        backtrack(row + 1, n)
        remove_queen(row, col) # @step:undo`,
    java: `void backtrack(int row, int n) {
    if (row == n) { res.add(copyBoard()); return; } // @step:found
    for (int col = 0; col < n; col++) {
${conflictLineCpp}
        placeQueen(row, col); // @step:choose
        backtrack(row + 1, n);
        removeQueen(row, col); // @step:undo
    }
}`,
    javascript: `function backtrack(row, n) {
    if (row === n) { res.push([...board]); return; } // @step:found
    for (let col = 0; col < n; col++) {
${conflictLineCpp}
        placeQueen(row, col); // @step:choose
        backtrack(row + 1, n);
        removeQueen(row, col); // @step:undo
    }
}`,
  };
}

function make141Templates(stageView: string, forwardBug: boolean): Record<LanguageId, string> {
  if (stageView === 'recursive_tree') {
    return {
      cpp: `int knapsackDFS(vector<int>& wgt, vector<int>& val, int i, int c) {
    if (i == 0 || c == 0) return 0; // @step:base
    if (wgt[i - 1] > c) return knapsackDFS(wgt, val, i - 1, c);
    int no = knapsackDFS(wgt, val, i - 1, c); // @step:call @note:暴力递归不缓存中间状态，同一 (i, c) 被重复展开
    int yes = knapsackDFS(wgt, val, i - 1, c - wgt[i - 1]) + val[i - 1]; // @step:overlap
    return max(no, yes);
}`,
      python: `def knapsack_dfs(wgt, val, i, c):
    if i == 0 or c == 0: return 0 # @step:base
    if wgt[i - 1] > c: return knapsack_dfs(wgt, val, i - 1, c)
    no = knapsack_dfs(wgt, val, i - 1, c) # @step:call @note:暴力搜索产生大量重叠子问题
    yes = knapsack_dfs(wgt, val, i - 1, c - wgt[i - 1]) + val[i - 1] # @step:overlap
    return max(no, yes)`,
      java: `int knapsackDFS(int[] wgt, int[] val, int i, int c) {
    if (i == 0 || c == 0) return 0; // @step:base
    if (wgt[i - 1] > c) return knapsackDFS(wgt, val, i - 1, c);
    int no = knapsackDFS(wgt, val, i - 1, c); // @step:call
    int yes = knapsackDFS(wgt, val, i - 1, c - wgt[i - 1]) + val[i - 1]; // @step:overlap
    return Math.max(no, yes);
}`,
      javascript: `function knapsackDFS(wgt, val, i, c) {
    if (i === 0 || c === 0) return 0; // @step:base
    if (wgt[i - 1] > c) return knapsackDFS(wgt, val, i - 1, c);
    const no = knapsackDFS(wgt, val, i - 1, c); // @step:call
    const yes = knapsackDFS(wgt, val, i - 1, c - wgt[i - 1]) + val[i - 1]; // @step:overlap
    return Math.max(no, yes);
}`,
    };
  }
  if (stageView === 'memo') {
    return {
      cpp: `int knapsackDFSMem(vector<int>& wgt, vector<int>& val, vector<vector<int>>& mem, int i, int c) {
    if (i == 0 || c == 0) return 0; // @step:base @note:触达基础情形，价值为 0
    if (mem[i][c] != -1) return mem[i][c]; // @step:overlap @note:命中 memo 记忆化缓存，直接飞线返回！
    int no = knapsackDFSMem(wgt, val, mem, i - 1, c); // @step:call
    int yes = wgt[i - 1] <= c ? knapsackDFSMem(wgt, val, mem, i - 1, c - wgt[i - 1]) + val[i - 1] : 0;
    return mem[i][c] = max(no, yes);
}`,
      python: `def knapsack_dfs_mem(wgt, val, mem, i, c):
    if i == 0 or c == 0: return 0 # @step:base @note:触达基础情形，返回 0
    if mem[i][c] != -1: return mem[i][c] # @step:overlap @note:直接命中缓存返回
    no = knapsack_dfs_mem(wgt, val, mem, i - 1, c) # @step:call
    yes = knapsack_dfs_mem(wgt, val, mem, i - 1, c - wgt[i - 1]) + val[i - 1] if wgt[i - 1] <= c else 0
    mem[i][c] = max(no, yes)
    return mem[i][c]`,
      java: `int knapsackDFSMem(int[] wgt, int[] val, int[][] mem, int i, int c) {
    if (i == 0 || c == 0) return 0; // @step:base
    if (mem[i][c] != -1) return mem[i][c]; // @step:overlap
    int no = knapsackDFSMem(wgt, val, mem, i - 1, c); // @step:call
    int yes = wgt[i - 1] <= c ? knapsackDFSMem(wgt, val, mem, i - 1, c - wgt[i - 1]) + val[i - 1] : 0;
    return mem[i][c] = Math.max(no, yes);
}`,
      javascript: `function knapsackDFSMem(wgt, val, mem, i, c) {
    if (i === 0 || c === 0) return 0; // @step:base
    if (mem[i][c] !== -1) return mem[i][c]; // @step:overlap
    const no = knapsackDFSMem(wgt, val, mem, i - 1, c); // @step:call
    const yes = wgt[i - 1] <= c ? knapsackDFSMem(wgt, val, mem, i - 1, c - wgt[i - 1]) + val[i - 1] : 0;
    return (mem[i][c] = Math.max(no, yes));
}`,
    };
  }
  if (stageView === 'dp_1d') {
    const loopCpp = forwardBug
      ? '        for (int c = 1; c <= cap; c++) { // @bug @step:loop @note:破坏实验：正序遍历会读到本轮已更新的 dp[c-w]，导致同一物品被重复选取！'
      : '        for (int c = cap; c >= 1; c--) { // @step:loop @note:倒序遍历保留上一行旧值，防止重复选取';
    const loopPy = forwardBug
      ? '        for c in range(1, cap + 1): # @bug @step:loop @note:正序遍历退化为完全背包！'
      : '        for c in range(cap, 0, -1): # @step:loop @note:倒序遍历防止物品重复选取';
    return {
      cpp: `int knapsackDPComp(vector<int>& wgt, vector<int>& val, int cap) {
    vector<int> dp(cap + 1, 0); // @step:init
    for (int i = 1; i <= wgt.size(); i++) {
${loopCpp}
            if (wgt[i - 1] <= c)
                dp[c] = max(dp[c], dp[c - wgt[i - 1]] + val[i - 1]); // @step:fill @note:原地覆盖更新一维 dp[c]
        }
    }
    return dp[cap]; // @step:done
}`,
      python: `def knapsack_dp_comp(wgt: list[int], val: list[int], cap: int) -> int:
    dp = [0] * (cap + 1) # @step:init
    for i in range(1, len(wgt) + 1):
${loopPy}
            if wgt[i - 1] <= c:
                dp[c] = max(dp[c], dp[c - wgt[i - 1]] + val[i - 1]) # @step:fill
    return dp[cap] # @step:done`,
      java: `int knapsackDPComp(int[] wgt, int[] val, int cap) {
    int[] dp = new int[cap + 1]; // @step:init
    for (int i = 1; i <= wgt.length; i++) {
${loopCpp}
            if (wgt[i - 1] <= c)
                dp[c] = Math.max(dp[c], dp[c - wgt[i - 1]] + val[i - 1]); // @step:fill
        }
    }
    return dp[cap]; // @step:done
}`,
      javascript: `function knapsackDPComp(wgt, val, cap) {
    const dp = new Array(cap + 1).fill(0); // @step:init
    for (let i = 1; i <= wgt.length; i++) {
${loopCpp}
            if (wgt[i - 1] <= c)
                dp[c] = Math.max(dp[c], dp[c - wgt[i - 1]] + val[i - 1]); // @step:fill
        }
    }
    return dp[cap]; // @step:done
}`,
    };
  }
  if (stageView === 'edit_distance') {
    return {
      cpp: `int editDistanceDP(string s, string t) {
    int n = s.size(), m = t.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0)); // @step:init
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (s[i - 1] == t[j - 1]) dp[i][j] = dp[i - 1][j - 1]; // @step:fill @note:字符相等无需编辑
            else dp[i][j] = min({dp[i][j - 1], dp[i - 1][j], dp[i - 1][j - 1]}) + 1;
        }
    }
    return dp[n][m]; // @step:done
}`,
      python: `def edit_distance_dp(s: str, t: str) -> int:
    n, m = len(s), len(t)
    dp = [[0] * (m + 1) for _ in range(n + 1)] # @step:init
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if s[i - 1] == t[j - 1]: dp[i][j] = dp[i - 1][j - 1] # @step:fill
            else: dp[i][j] = min(dp[i][j - 1], dp[i - 1][j], dp[i - 1][j - 1]) + 1
    return dp[n][m] # @step:done`,
      java: `int editDistanceDP(String s, String t) {
    int n = s.length(), m = t.length();
    int[][] dp = new int[n + 1][m + 1]; // @step:init
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (s.charAt(i - 1) == t.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1]; // @step:fill
            else dp[i][j] = Math.min(dp[i - 1][j - 1], Math.min(dp[i][j - 1], dp[i - 1][j])) + 1;
        }
    }
    return dp[n][m]; // @step:done
}`,
      javascript: `function editDistanceDP(s, t) {
    const n = s.length, m = t.length;
    const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)); // @step:init
    for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= m; j++) {
            if (s[i - 1] === t[j - 1]) dp[i][j] = dp[i - 1][j - 1]; // @step:fill
            else dp[i][j] = Math.min(dp[i - 1][j - 1], dp[i][j - 1], dp[i - 1][j]) + 1;
        }
    }
    return dp[n][m]; // @step:done
}`,
    };
  }

  // dp_2d
  return {
    cpp: `int knapsackDP(vector<int>& wgt, vector<int>& val, int cap) {
    int n = wgt.size();
    vector<vector<int>> dp(n + 1, vector<int>(cap + 1, 0)); // @step:init @note:初始化首行首列为 0
    for (int i = 1; i <= n; i++) {
        for (int c = 1; c <= cap; c++) {
            if (wgt[i - 1] > c) dp[i][c] = dp[i - 1][c]; // @step:skip @note:超重装不下，继承正上方
            else dp[i][c] = max(dp[i - 1][c], dp[i - 1][c - wgt[i - 1]] + val[i - 1]); // @step:fill @note:比较“不选”与“选当前物品”
        }
    }
    return dp[n][cap]; // @step:done @note:自右下角反向回溯最优方案
}`,
    python: `def knapsack_dp(wgt: list[int], val: list[int], cap: int) -> int:
    n = len(wgt)
    dp = [[0] * (cap + 1) for _ in range(n + 1)] # @step:init
    for i in range(1, n + 1):
        for c in range(1, cap + 1):
            if wgt[i - 1] > c: dp[i][c] = dp[i - 1][c] # @step:skip
            else: dp[i][c] = max(dp[i - 1][c], dp[i - 1][c - wgt[i - 1]] + val[i - 1]) # @step:fill
    return dp[n][cap] # @step:done`,
    java: `int knapsackDP(int[] wgt, int[] val, int cap) {
    int n = wgt.length;
    int[][] dp = new int[n + 1][cap + 1]; // @step:init
    for (int i = 1; i <= n; i++) {
        for (int c = 1; c <= cap; c++) {
            if (wgt[i - 1] > c) dp[i][c] = dp[i - 1][c]; // @step:skip
            else dp[i][c] = Math.max(dp[i - 1][c], dp[i - 1][c - wgt[i - 1]] + val[i - 1]); // @step:fill
        }
    }
    return dp[n][cap]; // @step:done
}`,
    javascript: `function knapsackDP(wgt, val, cap) {
    const n = wgt.length;
    const dp = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0)); // @step:init
    for (let i = 1; i <= n; i++) {
        for (let c = 1; c <= cap; c++) {
            if (wgt[i - 1] > c) dp[i][c] = dp[i - 1][c]; // @step:skip
            else dp[i][c] = Math.max(dp[i - 1][c], dp[i - 1][c - wgt[i - 1]] + val[i - 1]); // @step:fill
        }
    }
    return dp[n][cap]; // @step:done
}`,
  };
}

function make151Templates(mode: string): Record<LanguageId, string> {
  if (mode === 'fractional_knapsack') {
    return {
      cpp: `double fractionalKnapsack(vector<Item>& items, int cap) {
    sort(items.begin(), items.end(), byUnitValueDesc);
    double res = 0;
    for (auto& item : items) {
        if (item.w <= cap) { res += item.v; cap -= item.w; } // @step:take @note:按单位价值从高到低整件装入或按比例切割
        else { res += (double)item.v / item.w * cap; break; }
    }
    return res;
}`,
      python: `def fractional_knapsack(items, cap: int) -> float:
    items.sort(key=lambda x: x.v / x.w, reverse=True)
    res = 0.0
    for item in items:
        if item.w <= cap: res += item.v; cap -= item.w # @step:take
        else: res += (item.v / item.w) * cap; break
    return res`,
      java: `double fractionalKnapsack(Item[] items, int cap) {
    Arrays.sort(items, byUnitValueDesc);
    double res = 0;
    for (Item item : items) {
        if (item.w <= cap) { res += item.v; cap -= item.w; } // @step:take
        else { res += (double) item.v / item.w * cap; break; }
    }
    return res;
}`,
      javascript: `function fractionalKnapsack(items, cap) {
    items.sort((a, b) => b.v / b.w - a.v / a.w);
    let res = 0;
    for (const item of items) {
        if (item.w <= cap) { res += item.v; cap -= item.w; } // @step:take
        else { res += (item.v / item.w) * cap; break; }
    }
    return res;
}`,
    };
  }
  if (mode === 'coin_counterexample') {
    return {
      cpp: `int coinChangeGreedyFail(vector<int>& coins, int amt) {
    // 贪心策略每次选最大面值：对 [1, 3, 4] 凑 6 会选 4+1+1=3 枚（错失最优 3+3=2 枚）
    return count; // @bug @step:fail @note:局部贪心对 [1, 3, 4] 凑 6 失效
}`,
      python: `def coin_change_greedy_fail(coins, amt):
    # 贪心对 [1, 3, 4] 凑 6 得到 4+1+1 (3枚)，而非最优 3+3 (2枚)
    return count # @bug @step:fail @note:局部贪心对 [1, 3, 4] 凑 6 失效`,
      java: `int coinChangeGreedyFail(int[] coins, int amt) {
    // 贪心对 [1, 3, 4] 凑 6 失效（4+1+1 vs 3+3）
    return count; // @bug @step:fail @note:局部贪心对 [1, 3, 4] 凑 6 失效
}`,
      javascript: `function coinChangeGreedyFail(coins, amt) {
    // 贪心对 [1, 3, 4] 凑 6 失效（4+1+1 vs 3+3）
    return count; // @bug @step:fail @note:局部贪心对 [1, 3, 4] 凑 6 失效
}`,
    };
  }
  return {
    cpp: `int maxCapacity(vector<int>& ht) {
    int i = 0, j = ht.size() - 1, res = 0;
    while (i < j) {
        int cap = min(ht[i], ht[j]) * (j - i); // @step:step @note:贪心核心：移动较短板才有可能获得更大面积
        res = max(res, cap);
        if (ht[i] < ht[j]) i++; else j--;
    }
    return res;
}`,
    python: `def max_capacity(ht: list[int]) -> int:
    i, j, res = 0, len(ht) - 1, 0
    while i < j:
        res = max(res, min(ht[i], ht[j]) * (j - i)) # @step:step @note:向内收缩较短板
        if ht[i] < ht[j]: i += 1
        else: j -= 1
    return res`,
    java: `int maxCapacity(int[] ht) {
    int i = 0, j = ht.length - 1, res = 0;
    while (i < j) {
        res = Math.max(res, Math.min(ht[i], ht[j]) * (j - i)); // @step:step
        if (ht[i] < ht[j]) i++; else j--;
    }
    return res;
}`,
    javascript: `function maxCapacity(ht) {
    let i = 0, j = ht.length - 1, res = 0;
    while (i < j) {
        res = Math.max(res, Math.min(ht[i], ht[j]) * (j - i)); // @step:step
        if (ht[i] < ht[j]) i++; else j--;
    }
    return res;
}`,
  };
}

export const runStage6bLesson: LessonTracerRunner = (lessonId, input, controls, faults) => {
  const tracer = new CodeTracer(3000);

  if (lessonId === '12-1-divide-and-conquer') {
    const mode = String(controls.mode ?? 'hanoi');
    const parsed = parseAnchoredTemplates(make121Templates(mode));
    tracer.setAnchorMap(parsed.anchorMap);

    if (mode === 'build_tree') {
      const preorder = [3, 9, 2, 1, 7];
      const inorder = [9, 3, 1, 2, 7];
      const builtNodes: TreeNodeData[] = [];
      let idSeq = 0;

      const build = (i: number, l: number, r: number): string | null => {
        if (l > r) return null;
        const rootVal = preorder[i];
        const m = inorder.indexOf(rootVal);
        const nid = `bt_${++idSeq}`;
        builtNodes.push({
          id: nid,
          label: String(rootVal),
          leftId: null,
          rightId: null,
          state: 'pivot',
          subText: `[${l},${r}]`,
        });
        tracer.pushFrame('buildTree', `i=${i}, l=${l}, r=${r}`, { rootVal, m, leftLen: m - l });
        tracer.emit({
          semanticTag: 'push',
          isMajorStep: true,
          comparisonsDelta: 1,
          anchor: 'split',
          variables: { rootVal, preIdx: i, inIdx: m, leftRange: `[${l}, ${m - 1}]`, rightRange: `[${m + 1}, ${r}]` },
          scenes: [
            {
              id: 'inorder-arr',
              title: `中序遍历切割区间 [${l}, ${r}]，定位根节点 ${rootVal} 于下标 m=${m}`,
              kind: 'array',
              displayMode: 'boxes',
              activeRange: [l, r],
              items: inorder.map((v, idx) => ({
                id: `in_${idx}`,
                value: v,
                state: idx === m ? 'pivot' : idx >= l && idx <= r ? 'compare' : 'eliminated',
              })),
              pointers: [{ name: 'm', index: m, color: 'pivot' }],
            },
            {
              id: 'built-tree',
              title: '分治生长的二叉树',
              kind: 'tree',
              rootId: builtNodes[0].id,
              nodes: structuredClone(builtNodes),
            },
          ],
          explanation: `前序 i=${i} 确定当前根节点 ${rootVal}，在中序下标 m=${m} 切分为左区间 [${l},${m - 1}]（长度 ${m - l}）与右区间 [${m + 1},${r}]（右根前序下标 i+(m-l)+1=${i + (m - l) + 1}）。`,
        });

        const leftId = build(i + 1, l, m - 1);
        const rightId = build(i + 1 + (m - l), m + 1, r);
        const cur = builtNodes.find((x) => x.id === nid)!;
        cur.leftId = leftId;
        cur.rightId = rightId;
        cur.state = 'done';
        tracer.popFrame();
        return nid;
      };
      build(0, 0, inorder.length - 1);
    } else {
      const n = Math.max(2, Math.min(4, Number(input.n ?? 3)));
      const pegs: Record<'A' | 'B' | 'C', number[]> = {
        A: Array.from({ length: n }, (_, k) => n - k),
        B: [],
        C: [],
      };
      const callNodes: TreeNodeData[] = [];
      let cid = 0;

      const solve = (k: number, src: 'A' | 'B' | 'C', buf: 'A' | 'B' | 'C', tar: 'A' | 'B' | 'C', parentId: string | null, isLeft: boolean) => {
        const nid = `hn_${++cid}`;
        callNodes.push({ id: nid, label: `f(${k}:${src}→${tar})`, leftId: null, rightId: null, state: 'compare' });
        if (parentId) {
          const p = callNodes.find((x) => x.id === parentId)!;
          if (isLeft) p.leftId = nid;
          else p.rightId = nid;
        }
        tracer.pushFrame('hanoi', `i=${k}, ${src}->${tar}`, { i: k, src, buf, tar }, { highlightIds: [nid] });
        if (k === 1) {
          const disk = pegs[src].pop()!;
          pegs[tar].push(disk);
          callNodes.find((x) => x.id === nid)!.state = 'done';
          tracer.emit({
            semanticTag: 'swap',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'base',
            variables: { moveDisk: disk, from: src, to: tar },
            scenes: [
              {
                id: 'hanoi-pegs',
                title: `汉诺塔三柱分治（n=${n}）`,
                kind: 'special',
                variant: 'hanoi',
                payload: { maxDisk: n, pegs: [{ name: 'A', disks: [...pegs.A] }, { name: 'B', disks: [...pegs.B] }, { name: 'C', disks: [...pegs.C] }] },
              },
              {
                id: 'hanoi-tree',
                title: '分治递归分解树',
                kind: 'tree',
                rootId: callNodes[0].id,
                nodes: structuredClone(callNodes),
                isCallTree: true,
              },
            ],
            explanation: `最小子问题 i=1：将圆盘 ${disk} 从 ${src} 直接移至 ${tar}。`,
          });
          tracer.popFrame();
          return;
        }
        solve(k - 1, src, tar, buf, nid, true);
        const disk = pegs[src].pop()!;
        pegs[tar].push(disk);
        tracer.emit({
          semanticTag: 'swap',
          isMajorStep: true,
          swapsDelta: 1,
          anchor: 'move_bottom',
          variables: { moveDisk: disk, from: src, to: tar },
          scenes: [
            {
              id: 'hanoi-pegs',
              title: `汉诺塔三柱分治（n=${n}）`,
              kind: 'special',
              variant: 'hanoi',
              payload: { maxDisk: n, pegs: [{ name: 'A', disks: [...pegs.A] }, { name: 'B', disks: [...pegs.B] }, { name: 'C', disks: [...pegs.C] }] },
            },
            {
              id: 'hanoi-tree',
              title: '分治递归分解树',
              kind: 'tree',
              rootId: callNodes[0].id,
              nodes: structuredClone(callNodes),
              isCallTree: true,
            },
          ],
          explanation: `分治关键步：上方 ${k - 1} 个圆盘已整体挪至缓冲柱 ${buf}，现将第 ${disk} 号大盘从 ${src} 移至目标柱 ${tar}！`,
        });
        solve(k - 1, buf, src, tar, nid, false);
        callNodes.find((x) => x.id === nid)!.state = 'done';
        tracer.popFrame();
      };
      solve(n, 'A', 'B', 'C', null, true);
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

  if (lessonId === '13-1-backtracking') {
    const mode = String(controls.problem ?? 'n_queens');
    const disablePruning = Boolean(faults.disablePruning);
    const parsed = parseAnchoredTemplates(make131Templates(mode, disablePruning));
    tracer.setAnchorMap(parsed.anchorMap);

    if (mode === 'permutations') {
      const nums = Array.isArray(input.nums) ? input.nums.map(Number).slice(0, 3) : [1, 2, 3];
      const state: number[] = [];
      const used = new Array(nums.length).fill(false);
      const treeNodes: TreeNodeData[] = [{ id: 'root', label: '[]', leftId: null, rightId: null, state: 'default' }];
      let nid = 0;

      const dfs = (parentId: string) => {
        if (state.length === nums.length) {
          tracer.emit({
            semanticTag: 'found',
            isMajorStep: true,
            anchor: 'found',
            variables: { permutation: `[${state.join(',')}]` },
            scenes: [
              {
                id: 'perm-tree',
                title: '全排列回溯决策树',
                kind: 'tree',
                rootId: 'root',
                nodes: structuredClone(treeNodes),
                isCallTree: true,
              },
            ],
            explanation: `到达叶子节点，收集一个完整全排列 [${state.join(', ')}]！`,
          });
          return;
        }
        for (let i = 0; i < nums.length; i++) {
          if (used[i]) continue;
          used[i] = true;
          state.push(nums[i]);
          const id = `pm_${++nid}`;
          treeNodes.push({ id, label: `[${state.join(',')}]`, leftId: null, rightId: null, state: 'compare' });
          const p = treeNodes.find((x) => x.id === parentId)!;
          if (!p.leftId) p.leftId = id;
          else if (!p.rightId) p.rightId = id;

          tracer.pushFrame('backtrack', `state=[${state.join(',')}]`, { choice: nums[i] });
          tracer.emit({
            semanticTag: 'push',
            isMajorStep: true,
            anchor: 'choose',
            variables: { choice: nums[i], state: `[${state.join(',')}]` },
            scenes: [
              {
                id: 'perm-tree',
                title: '全排列回溯决策树',
                kind: 'tree',
                rootId: 'root',
                nodes: structuredClone(treeNodes),
                isCallTree: true,
              },
            ],
            explanation: `做出选择 ${nums[i]}，当前路径 [${state.join(', ')}]。`,
          });
          dfs(id);
          treeNodes.find((x) => x.id === id)!.state = 'done';
          state.pop();
          used[i] = false;
          tracer.popFrame();
        }
      };
      dfs('root');
    } else if (mode === 'subset_sum') {
      const choices = (Array.isArray(input.nums) ? input.nums.map(Number) : [3, 4, 5]).slice().sort((a, b) => a - b);
      const target = Number(input.target ?? 9);
      const state: number[] = [];
      const treeNodes: TreeNodeData[] = [{ id: 'ss_root', label: `sum=0`, leftId: null, rightId: null, state: 'default' }];
      let nid = 0;

      const dfsSub = (start: number, total: number, parentId: string) => {
        if (total === target) {
          tracer.emit({
            semanticTag: 'found',
            isMajorStep: true,
            anchor: 'found',
            variables: { target, total, subset: `[${state.join(',')}]` },
            scenes: [
              {
                id: 'subset-tree',
                title: `子集和回溯决策树 (target=${target})`,
                kind: 'tree',
                rootId: 'ss_root',
                nodes: structuredClone(treeNodes),
                isCallTree: true,
              },
            ],
            explanation: `命中目标和 ${target}！找到子集 [${state.join(', ')}]。`,
          });
          return;
        }
        for (let i = start; i < choices.length; i++) {
          if (i > start && choices[i] === choices[i - 1]) continue;
          if (!disablePruning && total + choices[i] > target) {
            const pid = `ss_${++nid}`;
            treeNodes.push({ id: pid, label: `×${total + choices[i]}`, leftId: null, rightId: null, state: 'conflict', subText: '剪枝' });
            const p = treeNodes.find((x) => x.id === parentId)!;
            if (!p.leftId) p.leftId = pid;
            else if (!p.rightId) p.rightId = pid;
            tracer.emit({
              semanticTag: 'prune',
              isMajorStep: true,
              anchor: 'prune',
              variables: { candidate: choices[i], total, nextSum: total + choices[i], target },
              scenes: [
                {
                  id: 'subset-tree',
                  title: `子集和回溯决策树 — 剪枝超过目标 ${target}`,
                  kind: 'tree',
                  rootId: 'ss_root',
                  nodes: structuredClone(treeNodes),
                  isCallTree: true,
                },
              ],
              explanation: `触发剪枝！${total} + ${choices[i]} = ${total + choices[i]} > ${target}，因数组已升序排列，直接 break 放弃后续更大元素！`,
            });
            break;
          }
          state.push(choices[i]);
          const id = `ss_${++nid}`;
          treeNodes.push({ id, label: `[${state.join(',')}]`, leftId: null, rightId: null, state: 'compare', subText: `sum=${total + choices[i]}` });
          const p = treeNodes.find((x) => x.id === parentId)!;
          if (!p.leftId) p.leftId = id;
          else if (!p.rightId) p.rightId = id;
          tracer.pushFrame('backtrack', `total=${total + choices[i]}`, { start: i, total: total + choices[i] });
          tracer.emit({
            semanticTag: 'push',
            isMajorStep: true,
            anchor: 'choose',
            variables: { choice: choices[i], total: total + choices[i], state: `[${state.join(',')}]` },
            scenes: [
              {
                id: 'subset-tree',
                title: `子集和回溯决策树 (target=${target})`,
                kind: 'tree',
                rootId: 'ss_root',
                nodes: structuredClone(treeNodes),
                isCallTree: true,
              },
            ],
            explanation: `选择 ${choices[i]}，当前和为 ${total + choices[i]}。`,
          });
          dfsSub(i + 1, total + choices[i], id);
          state.pop();
          tracer.popFrame();
        }
      };
      dfsSub(0, 0, 'ss_root');
    } else {
      const n = Math.max(4, Math.min(5, Number(input.n ?? 4)));
      const queens: number[] = Array(n).fill(-1);
      let solutions = 0;

      const buildBoard = (conflictPair?: { r1: number; c1: number; r2: number; c2: number }, tryCell?: [number, number]) => {
        const cells: MatrixCell[] = [];
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            const hasQ = queens[r] === c;
            const isTry = tryCell && tryCell[0] === r && tryCell[1] === c;
            const isConflict =
              (conflictPair &&
                ((conflictPair.r1 === r && conflictPair.c1 === c) ||
                  (conflictPair.r2 === r && conflictPair.c2 === c))) ||
              (isTry && conflictPair);
            cells.push({
              row: r,
              col: c,
              value: hasQ || isTry ? 'Q' : '',
              state: isConflict ? 'conflict' : hasQ ? 'done' : 'default',
            });
          }
        }
        return cells;
      };

      const findConflict = (row: number, col: number): { r1: number; c1: number; r2: number; c2: number } | null => {
        for (let r = 0; r < row; r++) {
          const c = queens[r];
          if (c === col || Math.abs(row - r) === Math.abs(col - c)) {
            return { r1: r, c1: c, r2: row, c2: col };
          }
        }
        return null;
      };

      const dfsQ = (row: number) => {
        if (solutions >= 1) return;
        if (row === n) {
          solutions++;
          tracer.emit({
            semanticTag: 'found',
            isMajorStep: true,
            anchor: 'found',
            variables: { row, solutions, placement: `[${queens.join(', ')}]` },
            scenes: [
              {
                id: 'nqueens-board',
                title: `${n} 皇后棋盘 — 找到可行解！`,
                kind: 'matrix',
                mode: 'chessboard',
                rowHeaders: Array.from({ length: n }, (_, i) => String(i)),
                colHeaders: Array.from({ length: n }, (_, i) => String(i)),
                cells: buildBoard(),
              },
            ],
            explanation: `成功放置全部 ${n} 个皇后！列位置为 [${queens.join(', ')}]。`,
          });
          return;
        }
        for (let col = 0; col < n; col++) {
          if (solutions >= 1) return;
          const cf = findConflict(row, col);
          if (cf && !disablePruning) {
            tracer.emit({
              semanticTag: 'prune',
              isMajorStep: true,
              comparisonsDelta: 1,
              anchor: 'prune',
              variables: { row, col, action: '剪枝跳过' },
              scenes: [
                {
                  id: 'nqueens-board',
                  title: `${n} 皇后棋盘 — 冲突剪枝 (第${row}行第${col}列)`,
                  kind: 'matrix',
                  mode: 'chessboard',
                  rowHeaders: Array.from({ length: n }, (_, i) => String(i)),
                  colHeaders: Array.from({ length: n }, (_, i) => String(i)),
                  cells: buildBoard(cf, [row, col]),
                  queenConflicts: [cf],
                },
              ],
              explanation: `剪枝！试图在 (${row}, ${col}) 放置皇后，但与 (${cf.r1}, ${cf.c1}) 发生同列或对角线攻击冲突，立即打叉回退！`,
            });
            continue;
          }

          queens[row] = col;
          tracer.pushFrame('backtrack', `row=${row}, col=${col}`, { row, col });
          tracer.emit({
            semanticTag: 'push',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'choose',
            variables: { row, col, queens: `[${queens.join(', ')}]` },
            scenes: [
              {
                id: 'nqueens-board',
                title: `${n} 皇后棋盘 — 在 (${row}, ${col}) 放置皇后`,
                kind: 'matrix',
                mode: 'chessboard',
                rowHeaders: Array.from({ length: n }, (_, i) => String(i)),
                colHeaders: Array.from({ length: n }, (_, i) => String(i)),
                cells: buildBoard(),
              },
            ],
            explanation: `做出选择：在第 ${row} 行第 ${col} 列放置皇后，进入第 ${row + 1} 行搜索。`,
          });

          dfsQ(row + 1);
          if (solutions >= 1) {
            tracer.popFrame();
            return;
          }
          queens[row] = -1;
          tracer.popFrame();
          tracer.emit({
            semanticTag: 'pop',
            isMajorStep: true,
            anchor: 'undo',
            variables: { row, col, action: '撤销选择 Undo' },
            scenes: [
              {
                id: 'nqueens-board',
                title: `${n} 皇后棋盘 — 撤销 (${row}, ${col}) 回溯`,
                kind: 'matrix',
                mode: 'chessboard',
                rowHeaders: Array.from({ length: n }, (_, i) => String(i)),
                colHeaders: Array.from({ length: n }, (_, i) => String(i)),
                cells: buildBoard(),
              },
            ],
            explanation: `Undo 状态回退：第 ${row} 行第 ${col} 列的后续分支无解，收回皇后并尝试下一列。`,
          });
        }
      };
      dfsQ(0);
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

  if (lessonId === '14-1-dynamic-programming') {
    const stageView = String(controls.dpStage ?? 'dp_2d');
    const forwardBug = Boolean(faults.forwardOrderBug);
    const parsed = parseAnchoredTemplates(make141Templates(stageView, forwardBug));
    tracer.setAnchorMap(parsed.anchorMap);

    const wgt = Array.isArray(input.wgt) ? input.wgt.map(Number) : [1, 2, 3];
    const val = Array.isArray(input.val) ? input.val.map(Number) : [5, 11, 15];
    // 放宽容量支持至 1..20（不再静默截断为 2..8）
    const cap = Math.max(1, Math.min(20, Number(input.cap ?? 5)));
    const n = Math.min(wgt.length, val.length);

    if (stageView === 'edit_distance') {
      const s = String(input.s ?? 'bag').slice(0, 8);
      const t = String(input.t ?? 'pack').slice(0, 8);
      const sn = s.length;
      const tm = t.length;
      const dp: number[][] = Array.from({ length: sn + 1 }, () => Array(tm + 1).fill(0));
      for (let i = 0; i <= sn; i++) dp[i][0] = i;
      for (let j = 0; j <= tm; j++) dp[0][j] = j;

      const rowHeaders = ['""', ...Array.from(s).map((c, idx) => `${idx + 1}:'${c}'`)];
      const colHeaders = ['""', ...Array.from(t).map((c, idx) => `${idx + 1}:'${c}'`)];

      const makeEdCells = (cr = -1, cc = -1): MatrixCell[] => {
        const res: MatrixCell[] = [];
        for (let r = 0; r <= sn; r++) {
          for (let c = 0; c <= tm; c++) {
            res.push({
              row: r,
              col: c,
              value: dp[r][c],
              state: r === cr && c === cc ? 'swap' : r === 0 || c === 0 ? 'compare' : dp[r][c] >= 0 ? 'done' : 'default',
              tooltip: `"${s.slice(0, r)}" → "${t.slice(0, c)}" 的最少编辑步数`,
              formula: r > 0 && c > 0 ? (s[r - 1] === t[c - 1] ? `dp[${r - 1}][${c - 1}]` : `min(左,上,左上) + 1`) : undefined,
            });
          }
        }
        return res;
      };

      tracer.emit({
        semanticTag: 'init',
        isMajorStep: true,
        anchor: 'init',
        variables: { s, t },
        scenes: [
          {
            id: 'dp-edit-table',
            title: `编辑距离 DP 表 ("${s}" → "${t}")`,
            kind: 'matrix',
            mode: 'dp_table',
            rowHeaders,
            colHeaders,
            cells: makeEdCells(),
          },
        ],
        explanation: `初始化首行首列边界：空串变为长度 k 前缀需要 k 次插入/删除操作。`,
      });

      for (let i = 1; i <= sn; i++) {
        for (let j = 1; j <= tm; j++) {
          const same = s[i - 1] === t[j - 1];
          dp[i][j] = same ? dp[i - 1][j - 1] : Math.min(dp[i][j - 1], dp[i - 1][j], dp[i - 1][j - 1]) + 1;
          tracer.emit({
            semanticTag: 'dp_fill',
            isMajorStep: true,
            swapsDelta: 1,
            anchor: 'fill',
            variables: { i, j, sChar: s[i - 1], tChar: t[j - 1], cost: dp[i][j] },
            scenes: [
              {
                id: 'dp-edit-table',
                title: `编辑距离 DP 表 ("${s}" → "${t}")`,
                kind: 'matrix',
                mode: 'dp_table',
                rowHeaders,
                colHeaders,
                cells: makeEdCells(i, j),
                dependencies: same
                  ? [{ from: [i - 1, j - 1], to: [i, j] }]
                  : [
                      { from: [i - 1, j - 1], to: [i, j] },
                      { from: [i - 1, j], to: [i, j] },
                      { from: [i, j - 1], to: [i, j] },
                    ],
                comparisonBubble: same ? `'${s[i - 1]}'=='${t[j - 1]}' 直接继承 ${dp[i - 1][j - 1]}` : `min(替换${dp[i - 1][j - 1]}, 删${dp[i - 1][j]}, 插${dp[i][j - 1]}) + 1 = ${dp[i][j]}`,
              },
            ],
            explanation: same
              ? `字符 '${s[i - 1]}' 与 '${t[j - 1]}' 相等，无需编辑，直接继承 dp[${i - 1}][${j - 1}]=${dp[i][j]}。`
              : `字符不同，取替换/删除/插入三方向最小值 + 1，得到 dp[${i}][${j}]=${dp[i][j]}。`,
          });
        }
      }
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        anchor: 'done',
        variables: { minEditDistance: dp[sn][tm] },
        scenes: [
          {
            id: 'dp-edit-table',
            title: `编辑距离计算完成：最少需要 ${dp[sn][tm]} 步操作`,
            kind: 'matrix',
            mode: 'dp_table',
            rowHeaders,
            colHeaders,
            cells: makeEdCells(sn, tm),
          },
        ],
        explanation: `最终编辑距离 dp[${sn}][${tm}] = ${dp[sn][tm]}。`,
      });
    } else if (stageView === 'recursive_tree' || stageView === 'memo') {
      const nodes: TreeNodeData[] = [];
      const seenStates = new Map<string, number>();
      let seq = 0;

      const dfs = (i: number, c: number, parentId: string | null, isLeft: boolean): number => {
        const key = `${i},${c}`;
        const prevVal = seenStates.get(key);
        const isBaseCase = i === 0 || c === 0;
        const isOverlap = !isBaseCase && prevVal !== undefined;
        const nid = `kn_${++seq}`;
        nodes.push({
          id: nid,
          label: `(${i},${c})`,
          leftId: null,
          rightId: null,
          state: isBaseCase ? 'done' : isOverlap ? (stageView === 'memo' ? 'done' : 'conflict') : 'compare',
          subText: isOverlap && stageView === 'memo' ? `命中缓存=${prevVal}` : isOverlap ? '重叠!' : undefined,
        });
        if (parentId) {
          const p = nodes.find((x) => x.id === parentId)!;
          if (isLeft) p.leftId = nid;
          else p.rightId = nid;
        }
        tracer.pushFrame('knapsackDFS', `i=${i}, c=${c}`, { i, c });
        tracer.emit({
          semanticTag: isBaseCase ? 'step' : isOverlap ? 'warning' : 'push',
          isMajorStep: true,
          comparisonsDelta: 1,
          anchor: isBaseCase ? 'base' : isOverlap ? 'overlap' : 'call',
          variables: { i, c, overlapDetected: isOverlap ? `重复子问题 (${i},${c})` : '否' },
          scenes: [
            {
              id: 'dp-rec-tree',
              title: stageView === 'memo' ? '阶段 2：记忆化搜索（命中 memo 直接缓存返回）' : '阶段 1：暴力递归树（标红重复子问题）',
              kind: 'tree',
              rootId: nodes[0].id,
              nodes: structuredClone(nodes),
              isCallTree: true,
            },
          ],
          explanation: isBaseCase
            ? `触达基础情形 (${i}, ${c})：剩余物品数或容量为 0，直接返回 0。`
            : isOverlap
            ? stageView === 'memo'
              ? `状态 (${i}, ${c}) 已在 memo 缓存中（值为 ${prevVal}），直接飞线返回，剪除重复展开！`
              : `发现重叠子问题 (${i}, ${c})！在暴力递归中被重复计算，导致 O(2ⁿ) 指数爆炸。`
            : `递归评估前 ${i} 个物品、剩余容量 ${c} 的最优价值。`,
        });

        if (stageView === 'memo' && isOverlap) {
          tracer.popFrame(String(prevVal));
          return prevVal;
        }
        let ans = 0;
        if (i > 0 && c > 0) {
          const no = dfs(i - 1, c, nid, true);
          const yes = wgt[i - 1] <= c ? dfs(i - 1, c - wgt[i - 1], nid, false) + val[i - 1] : 0;
          ans = Math.max(no, yes);
        }
        seenStates.set(key, ans);
        nodes.find((x) => x.id === nid)!.subText = `=${ans}`;
        if (!isOverlap) nodes.find((x) => x.id === nid)!.state = 'done';
        tracer.popFrame(String(ans));
        return ans;
      };
      dfs(n, cap, null, true);
    } else if (stageView === 'dp_1d') {
      const dp = Array(cap + 1).fill(0);
      const emit1D = (
        i: number,
        c: number,
        tag: 'init' | 'dp_fill' | 'warning' | 'complete',
        anchor: string,
        msg: string,
        bubble?: string,
        warning?: string
      ) => {
        const items = dp.map((v, idx) => ({
          id: `dp1d_${idx}`,
          value: v,
          state:
            idx === c
              ? warning
                ? ('conflict' as const)
                : ('swap' as const)
              : i > 0 && idx === c - wgt[i - 1]
              ? ('compare' as const)
              : ('default' as const),
        }));
        tracer.emit({
          semanticTag: tag,
          isMajorStep: true,
          swapsDelta: tag === 'dp_fill' || tag === 'warning' ? 1 : 0,
          anchor,
          variables: {
            item: i > 0 ? `物品${i}(重${wgt[i - 1]},价${val[i - 1]})` : '-',
            c,
            order: forwardBug ? '正序 1→cap (错误!)' : '倒序 cap→1 (正确)',
            dpArray: `[${dp.join(', ')}]`,
          },
          scenes: [
            {
              id: 'dp-1d-arr',
              title: `阶段 4：一维滚动数组优化（${forwardBug ? '正序遍历：错误退化为完全背包' : '倒序遍历：保留上一行旧状态'}）`,
              kind: 'array',
              displayMode: 'boxes',
              items,
              pointers: [
                ...(c >= 0 && c <= cap ? [{ name: 'dp[c]', index: c, color: 'swap' as const }] : []),
                ...(i > 0 && c - wgt[i - 1] >= 0 ? [{ name: 'c-w', index: c - wgt[i - 1], color: 'compare' as const }] : []),
              ],
            },
          ],
          warningBanner: warning,
          explanation: `${msg}${bubble ? ` (${bubble})` : ''}`,
        });
      };

      emit1D(0, -1, 'init', 'init', `初始化一维滚动数组 dp[0..${cap}] = 0。`);
      for (let i = 1; i <= n; i++) {
        // 精确追踪本轮物品 i 在每个容量 c 下被实际选取的次数，杜绝把上一轮物品的旧值误判为重复选取！
        const itemUseCount = new Array(cap + 1).fill(0);
        const cSeq = forwardBug
          ? Array.from({ length: cap }, (_, k) => k + 1)
          : Array.from({ length: cap }, (_, k) => cap - k);
        for (const c of cSeq) {
          if (wgt[i - 1] <= c) {
            const prevIdx = c - wgt[i - 1];
            const skipVal = dp[c];
            const takeVal = dp[prevIdx] + val[i - 1];
            const newVal = Math.max(skipVal, takeVal);
            let usedTimes = 0;
            if (takeVal > skipVal) {
              usedTimes = itemUseCount[prevIdx] + 1;
            }
            itemUseCount[c] = usedTimes;
            const repeated = forwardBug && usedTimes >= 2;
            dp[c] = newVal;
            emit1D(
              i,
              c,
              repeated ? 'warning' : 'dp_fill',
              repeated ? 'loop' : 'fill',
              repeated
                ? `警告！正序遍历导致 dp[${prevIdx}]=${dp[prevIdx]} 已经在本轮放入了物品${i}，现在在 c=${c} 处再次累加造成物品${i}被重复放入第 ${usedTimes} 次！`
                : `更新 dp[${c}] = max(不选=${skipVal}, 选物品${i}=${takeVal}) = ${newVal}。`,
              `max(${skipVal}, ${takeVal})`,
              repeated ? `正序遍历错误：物品 ${i} 在容量 ${c} 中被重复选取了 ${usedTimes} 次（退化为完全背包）！` : undefined
            );
          }
        }
      }
      emit1D(n, cap, 'complete', 'done', `一维滚动 DP 完成，最大价值 dp[${cap}] = ${dp[cap]}。`);
    } else {
      // dp_2d
      const dp: number[][] = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0));
      const rowHeaders = ['无物品 (i=0)', ...Array.from({ length: n }, (_, k) => `物品${k + 1} (w=${wgt[k]},v=${val[k]})`)];
      const colHeaders = Array.from({ length: cap + 1 }, (_, c) => `c=${c}`);

      const makeCells = (
        curR = -1,
        curC = -1,
        dep1?: [number, number],
        dep2?: [number, number],
        bestSet?: Set<string>
      ): MatrixCell[] => {
        const cells: MatrixCell[] = [];
        for (let r = 0; r <= n; r++) {
          for (let c = 0; c <= cap; c++) {
            const key = `${r}_${c}`;
            const isBest = bestSet?.has(key);
            const isCur = r === curR && c === curC;
            const isDep = (dep1 && dep1[0] === r && dep1[1] === c) || (dep2 && dep2[0] === r && dep2[1] === c);
            cells.push({
              row: r,
              col: c,
              value: dp[r][c],
              isBestPath: isBest,
              state: isCur ? 'swap' : isDep ? 'compare' : dp[r][c] > 0 ? 'done' : 'default',
              tooltip: r === 0 || c === 0 ? '边界初始状态：价值为 0' : `前 ${r} 个物品放入容量 ${c} 背包的最大价值`,
              formula: r > 0 && c > 0 ? `dp[${r}][${c}] = max(dp[${r - 1}][${c}], dp[${r - 1}][${c - wgt[r - 1]}]+${val[r - 1]})` : undefined,
            });
          }
        }
        return cells;
      };

      tracer.emit({
        semanticTag: 'init',
        isMajorStep: true,
        anchor: 'init',
        variables: { n, cap, wgt: `[${wgt.join(',')}]`, val: `[${val.join(',')}]` },
        scenes: [
          {
            id: 'dp-2d-table',
            title: '阶段 3：0-1 背包二维 DP 表格',
            kind: 'matrix',
            mode: 'dp_table',
            rowHeaders,
            colHeaders,
            cells: makeCells(),
          },
        ],
        explanation: `初始化 (${n + 1})×(${cap + 1}) 二维 dp 表，首行（无物品）和首列（容量为0）全为 0。`,
      });

      for (let i = 1; i <= n; i++) {
        for (let c = 1; c <= cap; c++) {
          const w = wgt[i - 1];
          const v = val[i - 1];
          const noVal = dp[i - 1][c];
          const canTake = w <= c;
          const yesVal = canTake ? dp[i - 1][c - w] + v : -1;
          dp[i][c] = canTake ? Math.max(noVal, yesVal) : noVal;

          const deps: { from: [number, number]; to: [number, number] }[] = [{ from: [i - 1, c], to: [i, c] }];
          if (canTake) deps.push({ from: [i - 1, c - w], to: [i, c] });

          tracer.emit({
            semanticTag: 'dp_fill',
            isMajorStep: true,
            comparisonsDelta: canTake ? 1 : 0,
            swapsDelta: 1,
            anchor: canTake ? 'fill' : 'skip',
            variables: { i, c, wgt_i: w, val_i: v, skip: noVal, take: canTake ? yesVal : '装不下', result: dp[i][c] },
            scenes: [
              {
                id: 'dp-2d-table',
                title: '阶段 3：0-1 背包二维 DP 表格（悬停格子可看状态转移公式）',
                kind: 'matrix',
                mode: 'dp_table',
                rowHeaders,
                colHeaders,
                cells: makeCells(i, c, [i - 1, c], canTake ? [i - 1, c - w] : undefined),
                dependencies: deps,
                comparisonBubble: canTake
                  ? `max(不选=${noVal}, 选=${dp[i - 1][c - w]}+${v}=${yesVal}) = ${dp[i][c]}`
                  : `w(${w}) > c(${c}) 装不下 → 继承 ${noVal}`,
              },
            ],
            explanation: canTake
              ? `填表 dp[${i}][${c}]：比较“不选物品${i}(${noVal})”与“选物品${i}(dp[${i - 1}][${c - w}] + ${v} = ${yesVal})”，取较大值 ${dp[i][c]}。`
              : `物品${i}重量 ${w} 大于当前容量 ${c}，直接继承正上方 dp[${i - 1}][${c}] = ${noVal}。`,
          });
        }
      }

      const bestSet = new Set<string>();
      const chosenItems: number[] = [];
      let remC = cap;
      for (let i = n; i >= 1; i--) {
        bestSet.add(`${i}_${remC}`);
        if (dp[i][remC] !== dp[i - 1][remC]) {
          chosenItems.push(i);
          remC -= wgt[i - 1];
        }
      }
      bestSet.add(`0_${remC}`);
      tracer.emit({
        semanticTag: 'complete',
        isMajorStep: true,
        anchor: 'done',
        variables: { maxValue: dp[n][cap], chosenItems: chosenItems.reverse().map((x) => `物品${x}`).join(', ') },
        scenes: [
          {
            id: 'dp-2d-table',
            title: `填表完成！绿色高亮最优选择回溯路径（总价值 = ${dp[n][cap]}）`,
            kind: 'matrix',
            mode: 'dp_table',
            rowHeaders,
            colHeaders,
            cells: makeCells(-1, -1, undefined, undefined, bestSet),
          },
        ],
        explanation: `从终点 dp[${n}][${cap}]=${dp[n][cap]} 反向回溯最优路径：最终选中 ${chosenItems.map((x) => `物品${x}`).join(' 与 ')}！`,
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

  // 15-1-greedy
  const mode = String(controls.problem ?? 'water_container');
  const parsed = parseAnchoredTemplates(make151Templates(mode));
  tracer.setAnchorMap(parsed.anchorMap);

  if (mode === 'fractional_knapsack') {
    const cap = Number(input.cap ?? 50);
    const items = [
      { name: '物品A', weight: 10, value: 60 },
      { name: '物品B', weight: 20, value: 100 },
      { name: '物品C', weight: 30, value: 120 },
    ]
      .map((x) => ({ ...x, ratio: x.value / x.weight, takenFraction: 0 }))
      .sort((a, b) => b.ratio - a.ratio);
    let rem = cap;
    let totalVal = 0;
    for (const it of items) {
      if (rem <= 0) break;
      const take = Math.min(1, rem / it.weight);
      it.takenFraction = take;
      rem -= it.weight * take;
      totalVal += it.value * take;
      tracer.emit({
        semanticTag: 'swap',
        isMajorStep: true,
        swapsDelta: 1,
        anchor: 'take',
        variables: { item: it.name, ratio: it.ratio, takenPercent: `${Math.round(take * 100)}%`, totalVal: totalVal.toFixed(1) },
        scenes: [
          {
            id: 'frac-ks',
            title: '分数背包：按单位价值（性价比）贪心装入与按比例切割',
            kind: 'special',
            variant: 'fractional_knapsack',
            payload: { capacity: cap, usedWeight: cap - rem, items: structuredClone(items) },
          },
        ],
        explanation: `贪心优先装入性价比最高的 ${it.name}（单位价值 ${it.ratio.toFixed(1)}），装入比例 ${Math.round(take * 100)}%，累计总价值 ${totalVal.toFixed(1)}。`,
      });
    }
  } else if (mode === 'coin_counterexample') {
    const amt = 6;
    tracer.emit({
      semanticTag: 'warning',
      isMajorStep: true,
      anchor: 'fail',
      variables: { coins: '[1, 3, 4]', target: amt },
      scenes: [
        {
          id: 'coin-cmp',
          title: '贪心失效反例对照台：硬币 [1, 3, 4] 凑 6 元',
          kind: 'array',
          displayMode: 'boxes',
          items: [
            { id: 'g1', value: '4+1+1 (3枚)', state: 'conflict', subLabel: '贪心局部最优' },
            { id: 'd1', value: '3+3 (2枚)', state: 'done', subLabel: 'DP 全局最优' },
          ],
        },
      ],
      warningBanner: '贪心失效警告：硬币面值 [1, 3, 4] 凑 6 时，贪心选最大面值 4 导致需要 3 枚（4+1+1），而 DP 最优解仅需 2 枚（3+3）！',
      explanation: `在任意面值硬币问题中，“每次选最大面值”不满足贪心选择性质；必须用反例检验后再决定使用贪心还是动态规划。`,
    });
  } else {
    const heights = Array.isArray(input.heights) ? input.heights.map(Number) : [3, 8, 5, 2, 7, 7, 3, 4];
    let i = 0;
    let j = heights.length - 1;
    let maxArea = 0;
    while (i < j) {
      const curArea = Math.min(heights[i], heights[j]) * (j - i);
      maxArea = Math.max(maxArea, curArea);
      tracer.emit({
        semanticTag: 'compare',
        isMajorStep: true,
        comparisonsDelta: 1,
        anchor: 'step',
        variables: { i, j, h_i: heights[i], h_j: heights[j], curArea, maxArea },
        scenes: [
          {
            id: 'water-view',
            title: '最大容量（接水容器）：双指针向内移动较短板',
            kind: 'special',
            variant: 'water_container',
            payload: { heights, left: i, right: j, curArea, maxArea },
          },
        ],
        explanation: `当前区间 [${i}, ${j}] 面积 = min(${heights[i]}, ${heights[j]}) × ${j - i} = ${curArea}（历史最大 ${maxArea}）。由于移动长板不可能让短板变高且宽度减小，贪心选择移动较短板！`,
      });
      if (heights[i] < heights[j]) i++;
      else j--;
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
