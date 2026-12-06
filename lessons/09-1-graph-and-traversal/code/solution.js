function graphBFS(adj, start) {
    const q = [start], visited = new Set([start]);
    while (q.length > 0) {
        const cur = q.shift();
        for (const nxt of adj[cur]) {
            if (visited.has(nxt)) continue;
            visited.add(nxt);
            q.push(nxt);
        }
    }
}