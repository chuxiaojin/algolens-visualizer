vector<string> graphBFS(Graph& g, string start) {
    queue<string> q; unordered_set<string> visited;
    q.push(start); visited.insert(start);
    while (!q.empty()) {
        string cur = q.front(); q.pop();
        for (auto& nxt : g.adj[cur]) {
            if (visited.count(nxt)) continue;
            visited.insert(nxt);
            q.push(nxt);
        }
    }
}