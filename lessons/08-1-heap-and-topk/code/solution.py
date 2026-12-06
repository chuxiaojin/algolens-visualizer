def build_max_heap(heap: list[int]):
    n = len(heap)
    for start in range(n // 2 - 1, -1, -1):
        i = start
        while True:
            l, r, ma = 2 * i + 1, 2 * i + 2, i
            if l < n and heap[l] > heap[ma]: ma = l
            if r < n and heap[r] > heap[ma]: ma = r
            if ma == i: break
            heap[i], heap[ma] = heap[ma], heap[i]
            i = ma
    return heap