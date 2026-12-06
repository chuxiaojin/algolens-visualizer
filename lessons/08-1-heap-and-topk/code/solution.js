function buildMaxHeap(heap) {
    const n = heap.length;
    for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
        let i = start;
        while (true) {
            const l = 2 * i + 1, r = 2 * i + 2;
            let ma = i;
            if (l < n && heap[l] > heap[ma]) ma = l;
            if (r < n && heap[r] > heap[ma]) ma = r;
            if (ma === i) break;
            [heap[i], heap[ma]] = [heap[ma], heap[i]];
            i = ma;
        }
    }
    return heap;
}