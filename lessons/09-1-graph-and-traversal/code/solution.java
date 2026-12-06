void graphBFS(Map<String, List<String>> adj, String start) {
    Queue<String> q = new LinkedList<>(); Set<String> visited = new HashSet<>();
    q.offer(start); visited.add(start);
    while (!q.isEmpty()) {
        String cur = q.poll();
        for (String nxt : adj.get(cur)) {
            if (visited.contains(nxt)) continue;
            visited.add(nxt);
            q.offer(nxt);
        }
    }
}