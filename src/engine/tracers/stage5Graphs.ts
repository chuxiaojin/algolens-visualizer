import { CodeTracer } from '../CodeTracer';
import { parseAnchoredTemplates } from '../codeAnchors';
import { GraphEdge, GraphVertex, LanguageId } from '../../types/trace';
import { LessonTracerRunner } from './stage1Foundations';

function make091Templates(mode: string, disableVisited: boolean): Record<LanguageId, string> {
  if (mode === 'dfs') {
    if (disableVisited) {
      return {
        cpp: `void graphDFS(Graph& g, string cur) { // @step:init
    visit(cur); // @step:visit
    for (auto& nxt : g.adj[cur]) {
        // 错误：未检查 visited，遇到无向边/环路将无限递归！
        graphDFS(g, nxt); // @bug @step:bug @note:缺少 visited 去重导致环路死循环！
    }
}`,
        python: `def graph_dfs(adj, cur): # @step:init
    visit(cur) # @step:visit
    for nxt in adj[cur]:
        # 错误：缺少 visited 检查导致环路死循环！
        graph_dfs(adj, nxt) # @bug @step:bug @note:缺少 visited 去重导致环路死循环！`,
        java: `void graphDFS(Map<String, List<String>> adj, String cur) { // @step:init
    visit(cur); // @step:visit
    for (String nxt : adj.get(cur)) {
        // 错误：缺少 visited 检查！
        graphDFS(adj, nxt); // @bug @step:bug @note:缺少 visited 去重导致环路死循环！
    }
}`,
        javascript: `function graphDFS(adj, cur) { // @step:init
    visit(cur); // @step:visit
    for (const nxt of adj[cur]) {
        // 错误：缺少 visited 检查！
        graphDFS(adj, nxt); // @bug @step:bug @note:缺少 visited 去重导致环路死循环！
    }
}`,
      };
    }
    return {
      cpp: `void graphDFS(Graph& g, string cur, unordered_set<string>& visited) { // @step:init
    visited.insert(cur); // @step:visit @note:进入顶点即标记 visited 防止成环死循环
    for (auto& nxt : g.adj[cur]) {
        if (visited.count(nxt)) continue;
        graphDFS(g, nxt, visited);
    }
}`,
      python: `def graph_dfs(adj, cur, visited): # @step:init
    visited.add(cur) # @step:visit @note:标记已访问
    for nxt in adj[cur]:
        if nxt in visited: continue
        graph_dfs(adj, nxt, visited)`,
      java: `void graphDFS(Map<String, List<String>> adj, String cur, Set<String> visited) { // @step:init
    visited.add(cur); // @step:visit
    for (String nxt : adj.get(cur)) {
        if (visited.contains(nxt)) continue;
        graphDFS(adj, nxt, visited);
    }
}`,
      javascript: `function graphDFS(adj, cur, visited) { // @step:init
    visited.add(cur); // @step:visit
    for (const nxt of adj[cur]) {
        if (visited.has(nxt)) continue;
        graphDFS(adj, nxt, visited);
    }
}`,
    };
  }

  if (disableVisited) {
    return {
      cpp: `void graphBFSBuggy(Graph& g, string start) {
    queue<string> q;
    q.push(start); // @step:init
    while (!q.empty()) {
        string cur = q.front(); q.pop(); // @step:dequeue
        for (auto& nxt : g.adj[cur]) {
            // 错误：未维护 visited 集合直接入队，环路将导致无限排队！
            q.push(nxt); // @bug @step:enqueue,bug @note:缺少 visited 去重直接入队将导致环路死循环！
        }
    }
}`,
      python: `def graph_bfs_buggy(adj, start):
    q = deque([start]) # @step:init
    while q:
        cur = q.popleft() # @step:dequeue
        for nxt in adj[cur]:
            # 错误：缺少 visited 检查！
            q.append(nxt) # @bug @step:enqueue,bug @note:缺少 visited 去重直接入队将导致环路死循环！`,
      java: `void graphBFSBuggy(Map<String, List<String>> adj, String start) {
    Queue<String> q = new LinkedList<>();
    q.offer(start); // @step:init
    while (!q.isEmpty()) {
        String cur = q.poll(); // @step:dequeue
        for (String nxt : adj.get(cur)) {
            // 错误：缺少 visited 检查！
            q.offer(nxt); // @bug @step:enqueue,bug @note:缺少 visited 去重直接入队将导致环路死循环！
        }
    }
}`,
      javascript: `function graphBFSBuggy(adj, start) {
    const q = [start]; // @step:init
    while (q.length > 0) {
        const cur = q.shift(); // @step:dequeue
        for (const nxt of adj[cur]) {
            // 错误：缺少 visited 检查！
            q.push(nxt); // @bug @step:enqueue,bug @note:缺少 visited 去重直接入队将导致环路死循环！
        }
    }
}`,
    };
  }

  return {
    cpp: `vector<string> graphBFS(Graph& g, string start) {
    queue<string> q; unordered_set<string> visited;
    q.push(start); visited.insert(start); // @step:init @note:入队即标记 visited，避免同一顶点重复入队
    while (!q.empty()) {
        string cur = q.front(); q.pop(); // @step:dequeue
        for (auto& nxt : g.adj[cur]) {
            if (visited.count(nxt)) continue;
            visited.insert(nxt);
            q.push(nxt); // @step:enqueue @note:标记并入队扩展波纹
        }
    }
}`,
    python: `def graph_bfs(adj: dict[str, list[str]], start: str):
    q = deque([start]); visited = {start} # @step:init @note:入队时立即标记 visited
    while q:
        cur = q.popleft() # @step:dequeue
        for nxt in adj[cur]:
            if nxt in visited: continue
            visited.add(nxt)
            q.append(nxt) # @step:enqueue`,
    java: `void graphBFS(Map<String, List<String>> adj, String start) {
    Queue<String> q = new LinkedList<>(); Set<String> visited = new HashSet<>();
    q.offer(start); visited.add(start); // @step:init
    while (!q.isEmpty()) {
        String cur = q.poll(); // @step:dequeue
        for (String nxt : adj.get(cur)) {
            if (visited.contains(nxt)) continue;
            visited.add(nxt);
            q.offer(nxt); // @step:enqueue
        }
    }
}`,
    javascript: `function graphBFS(adj, start) {
    const q = [start], visited = new Set([start]); // @step:init
    while (q.length > 0) {
        const cur = q.shift(); // @step:dequeue
        for (const nxt of adj[cur]) {
            if (visited.has(nxt)) continue;
            visited.add(nxt);
            q.push(nxt); // @step:enqueue
        }
    }
}`,
  };
}

export const runStage5Lesson: LessonTracerRunner = (lessonId, input, controls, faults) => {
  const tracer = new CodeTracer(3000);
  const mode = String(controls.traversal ?? 'bfs');
  const disableVisited = Boolean(faults.disableVisited);
  const parsed = parseAnchoredTemplates(make091Templates(mode, disableVisited));
  tracer.setAnchorMap(parsed.anchorMap);

  const defaultVertices = [
    { id: 'v_A', label: 'A', x: 75, y: 130 },
    { id: 'v_B', label: 'B', x: 185, y: 55 },
    { id: 'v_C', label: 'C', x: 185, y: 205 },
    { id: 'v_D', label: 'D', x: 315, y: 55 },
    { id: 'v_E', label: 'E', x: 315, y: 205 },
    { id: 'v_F', label: 'F', x: 395, y: 130 },
  ];
  const defaultEdges = [
    { from: 'v_A', to: 'v_B', weight: 2 },
    { from: 'v_A', to: 'v_C', weight: 4 },
    { from: 'v_B', to: 'v_D', weight: 3 },
    { from: 'v_B', to: 'v_C', weight: 1 },
    { from: 'v_C', to: 'v_E', weight: 5 },
    { from: 'v_D', to: 'v_F', weight: 2 },
    { from: 'v_E', to: 'v_F', weight: 1 },
  ];

  const rawG =
    (input.graph as {
      vertices?: { id: string; label: string; x: number; y: number }[];
      edges?: { from: string; to: string; weight?: number }[];
      directed?: boolean;
      weighted?: boolean;
    }) ?? {};

  const verticesBase = rawG.vertices && rawG.vertices.length > 0 ? rawG.vertices : defaultVertices;
  const edgesBase = rawG.edges && rawG.edges.length > 0 ? rawG.edges : defaultEdges;
  const directed = Boolean(rawG.directed ?? false);
  const weighted = Boolean(rawG.weighted ?? true);

  const adj = new Map<string, string[]>();
  verticesBase.forEach((v) => adj.set(v.id, []));
  edgesBase.forEach((e) => {
    adj.get(e.from)?.push(e.to);
    if (!directed) adj.get(e.to)?.push(e.from);
  });

  const labelOf = (id: string) => verticesBase.find((v) => v.id === id)?.label ?? id;
  const startId = verticesBase[0].id;
  const visitedSet = new Set<string>();
  const distances = new Map<string, number>();

  const emitGraph = (
    tag: 'init' | 'compare' | 'found' | 'warning' | 'complete',
    anchor: string,
    msg: string,
    activeId: string | null,
    auxTitle: string,
    auxItems: string[],
    warning?: string
  ) => {
    const vertices: GraphVertex[] = verticesBase.map((v) => ({
      ...v,
      distance: distances.get(v.id),
      state: v.id === activeId ? (warning ? 'conflict' : 'swap') : visitedSet.has(v.id) ? 'done' : 'default',
    }));
    const edges: GraphEdge[] = edgesBase.map((e, i) => ({
      id: `ge_${i}`,
      from: e.from,
      to: e.to,
      weight: e.weight ?? 1,
      directed,
      state:
        e.from === activeId || (!directed && e.to === activeId)
          ? 'compare'
          : visitedSet.has(e.from) && visitedSet.has(e.to)
          ? 'done'
          : 'default',
    }));

    tracer.emit({
      semanticTag: tag,
      isMajorStep: true,
      comparisonsDelta: 1,
      anchor,
      variables: {
        mode: mode.toUpperCase(),
        activeVertex: activeId ? labelOf(activeId) : '无',
        visitedCount: visitedSet.size,
      },
      scenes: [
        {
          id: 'graph-tri',
          title: `图遍历三视图联动（图画布 ↔ 邻接矩阵 ↔ 邻接表）`,
          kind: 'graph',
          directed,
          weighted,
          vertices,
          edges,
          auxStructure: { title: auxTitle, items: auxItems },
          visitedSet: Array.from(visitedSet).map(labelOf),
          showMatrices: true,
        },
      ],
      warningBanner: warning,
      explanation: msg,
    });
  };

  if (mode === 'dfs') {
    emitGraph('init', 'init', `从起点 ${labelOf(startId)} 启动深度优先遍历 (DFS)。`, null, '递归调用栈', []);
    let loopGuard = 0;
    const dfs = (u: string) => {
      loopGuard++;
      if (disableVisited && loopGuard > 12) {
        emitGraph(
          'warning',
          'bug',
          `陷入环路死循环！由于关闭了 visited 去重集合，DFS 在图环路中无限往返！`,
          u,
          '递归栈(溢出警告)',
          ['...无限循环'],
          '检测到图环路死循环：忘记维护 visited 集合！'
        );
        return;
      }
      if (!disableVisited) visitedSet.add(u);
      tracer.pushFrame('dfs', `v=${labelOf(u)}`, { current: labelOf(u) }, { highlightIds: [u] });
      emitGraph('found', 'visit', `深入访问顶点 ${labelOf(u)}，将其加入 visited 集合。`, u, 'DFS 递归栈', [labelOf(u)]);
      for (const nxt of adj.get(u) ?? []) {
        if (!disableVisited && visitedSet.has(nxt)) continue;
        dfs(nxt);
        if (disableVisited && loopGuard > 12) break;
      }
      tracer.popFrame();
    };
    dfs(startId);
  } else {
    const queue: string[] = [startId];
    distances.set(startId, 0);
    if (!disableVisited) visitedSet.add(startId);
    emitGraph(
      'init',
      'init',
      `BFS 初始化：起点 ${labelOf(startId)} 入队${disableVisited ? '' : '并立即标记 visited'}。`,
      startId,
      'BFS 辅助队列',
      queue.map(labelOf)
    );

    let guard = 0;
    while (queue.length > 0) {
      guard++;
      if (disableVisited && guard > 14) {
        emitGraph(
          'warning',
          'bug',
          `环路无限入队死循环！由于未标记 visited，相邻节点反复互相入队，队列无限膨胀！`,
          queue[0],
          'BFS 队列(爆炸警告)',
          queue.slice(0, 6).map(labelOf),
          '检测到 BFS 环路死循环：未在入队时标记 visited！'
        );
        break;
      }
      const cur = queue.shift()!;
      const curD = distances.get(cur) ?? 0;
      emitGraph('compare', 'dequeue', `队首 ${labelOf(cur)}（距离 d=${curD}）出队，准备探索其所有邻接顶点。`, cur, 'BFS 辅助队列', queue.map(labelOf));

      for (const nxt of adj.get(cur) ?? []) {
        if (!disableVisited && visitedSet.has(nxt)) continue;
        if (!disableVisited) visitedSet.add(nxt);
        if (!distances.has(nxt)) distances.set(nxt, curD + 1);
        queue.push(nxt);
        emitGraph(
          'found',
          'enqueue',
          `发现邻接顶点 ${labelOf(nxt)}（层距 d=${curD + 1}），立即标记 visited 并入队！`,
          nxt,
          'BFS 辅助队列',
          queue.map(labelOf)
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
