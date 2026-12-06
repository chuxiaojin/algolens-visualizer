void buildMaxHeap(int[] heap) {
    int n = heap.length;
    for (int start = n / 2 - 1; start >= 0; start--) {
        int i = start;
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, ma = i;
            if (l < n && heap[l] > heap[ma]) ma = l;
            if (r < n && heap[r] > heap[ma]) ma = r;
            if (ma == i) break;
            int t = heap[i]; heap[i] = heap[ma]; heap[ma] = t;
            i = ma;
        }
    }
    return;
}