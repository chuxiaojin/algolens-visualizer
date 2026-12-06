def graph_bfs(adj: dict[str, list[str]], start: str):
    q = deque([start]); visited = {start}
    while q:
        cur = q.popleft()
        for nxt in adj[cur]:
            if nxt in visited: continue
            visited.add(nxt)
            q.append(nxt)